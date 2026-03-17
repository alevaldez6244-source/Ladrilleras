import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRole } from '../hooks/useRole';
import api from '../services/api';
import { Cloud, Sun, CloudRain, Snowflake, CheckCircle, Flame, Eye } from 'lucide-react';

const CLIMA_ICONS = {
  Soleado: <Sun className="w-5 h-5 text-yellow-500" />,
  Lluvia: <CloudRain className="w-5 h-5 text-blue-500" />,
  Nublado: <Cloud className="w-5 h-5 text-gray-500" />,
  Helada: <Snowflake className="w-5 h-5 text-cyan-400" />,
};

export default function Produccion() {
  const { user } = useAuth();
  const { puedeEditarProduccion } = useRole();
  const empresaId = parseInt(localStorage.getItem('x-empresa-id') || user?.empresa_id || 1);

  const [tab, setTab] = useState('lotes');
  const [lotes, setLotes] = useState([]);
  const [hornos, setHornos] = useState([]);
  const [climas, setClimas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const [nuevoLote, setNuevoLote] = useState({ horno_id: '', combustible_estimado: '', combustible_tipo: 'Leña' });
  const [nuevoClima, setNuevoClima] = useState({ condicion: 'Soleado', temperatura: '', fecha: new Date().toISOString().split('T')[0] });
  const [clasificando, setClasificando] = useState(null);
  const [clasData, setClasData] = useState({ cantidad_primera: '', cantidad_segunda: '', cantidad_mermas: '' });

  const fetchData = async () => {
    const [l, h, c] = await Promise.all([
      api.get(`/produccion/lotes?empresa_id=${empresaId}`),
      api.get(`/produccion/hornos?empresa_id=${empresaId}`),
      api.get(`/produccion/clima?empresa_id=${empresaId}`),
    ]);
    setLotes(l.data);
    setHornos(h.data);
    setClimas(c.data);
  };

  useEffect(() => { fetchData(); }, []);

  const crearLote = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/produccion/lotes', { ...nuevoLote, empresa_id: empresaId, horno_id: parseInt(nuevoLote.horno_id), combustible_estimado: parseFloat(nuevoLote.combustible_estimado) });
      setMsg('Lote creado exitosamente');
      setNuevoLote({ horno_id: '', combustible_estimado: '', combustible_tipo: 'Leña' });
      fetchData();
    } catch { setMsg('Error al crear lote'); }
    setLoading(false);
  };

  const registrarClima = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/produccion/clima', { ...nuevoClima, empresa_id: empresaId, temperatura: nuevoClima.temperatura ? parseFloat(nuevoClima.temperatura) : null });
      setMsg('Clima registrado');
      fetchData();
    } catch { setMsg('Error al registrar clima'); }
    setLoading(false);
  };

  const clasificarLote = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put(`/produccion/lotes/${clasificando}/clasificar`, {
        cantidad_primera: parseInt(clasData.cantidad_primera),
        cantidad_segunda: parseInt(clasData.cantidad_segunda),
        cantidad_mermas: parseInt(clasData.cantidad_mermas),
      });
      setMsg('Lote clasificado correctamente');
      setClasificando(null);
      fetchData();
    } catch { setMsg('Error al clasificar'); }
    setLoading(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {msg && <div className="bg-teal-50 border border-teal-200 text-teal-800 px-4 py-3 rounded-xl text-sm font-medium">{msg} <button className="ml-2 text-teal-500 hover:text-teal-700" onClick={() => setMsg('')}>✕</button></div>}

      {/* Banner solo lectura para Propietario u otros sin permiso edición */}
      {!puedeEditarProduccion && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <Eye className="w-4 h-4 shrink-0" /> <span><strong>Modo visualización:</strong> Tu rol solo permite consultar los registros de producción.</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-0">
        {['lotes', 'clima'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-5 py-2.5 text-sm font-semibold rounded-t-lg transition-all ${tab === t ? 'bg-white border border-b-white border-gray-200 text-teal-600 -mb-px' : 'text-gray-500 hover:text-gray-700'}`}>
            {t === 'lotes' ? '🔥 Lotes de Quemado' : '🌤️ Registro Climático'}
          </button>
        ))}
      </div>

      {tab === 'lotes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Formulario nuevo lote — solo si puede editar */}
          {puedeEditarProduccion && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Flame className="w-5 h-5 text-orange-500" /> Nuevo Lote de Quemado</h3>
              <form onSubmit={crearLote} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Horno</label>
                  <select required value={nuevoLote.horno_id} onChange={e => setNuevoLote({...nuevoLote, horno_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
                    <option value="">Selecciona un horno</option>
                    {hornos.map(h => <option key={h.id} value={h.id}>{h.nombre} (cap. {h.capacidad_estimada?.toLocaleString()} uds)</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Tipo Combustible</label>
                    <select value={nuevoLote.combustible_tipo} onChange={e => setNuevoLote({...nuevoLote, combustible_tipo: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
                      <option>Leña</option><option>Gas</option><option>Carbón</option><option>Otro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Cantidad (ton)</label>
                    <input type="number" step="0.1" required value={nuevoLote.combustible_estimado} onChange={e => setNuevoLote({...nuevoLote, combustible_estimado: e.target.value})} placeholder="Ej: 2.5" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                  </div>
                </div>
                <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white py-2.5 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-60">
                  {loading ? 'Guardando...' : '🔥 Iniciar Lote de Quemado'}
                </button>
              </form>
            </div>
          )}

          {/* Lista de lotes — siempre visible */}
          <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-6 ${!puedeEditarProduccion ? 'col-span-2' : ''}`}>
            <h3 className="font-bold text-gray-800 mb-4">Lotes Activos y Recientes</h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {lotes.length === 0 && <p className="text-gray-400 text-sm text-center py-6">No hay lotes registrados aún</p>}
              {lotes.map(l => (
                <div key={l.id} className={`rounded-xl p-4 border ${l.estado === 'EN_QUEMADO' ? 'bg-orange-50 border-orange-200' : 'bg-green-50 border-green-200'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${l.estado === 'EN_QUEMADO' ? 'bg-orange-200 text-orange-800' : 'bg-green-200 text-green-800'}`}>{l.estado}</span>
                      <p className="text-sm text-gray-700 mt-1">Horno #{l.horno_id} · {l.combustible_estimado} ton {l.combustible_tipo}</p>
                      {l.estado === 'CLASIFICADO' && <p className="text-xs text-gray-500 mt-1">1ra: {l.cantidad_primera} · 2da: {l.cantidad_segunda} · Mermas: {l.cantidad_mermas}</p>}
                    </div>
                    {/* Botón clasificar solo si puede editar y el lote está activo */}
                    {puedeEditarProduccion && l.estado === 'EN_QUEMADO' && (
                      <button onClick={() => { setClasificando(l.id); setClasData({cantidad_primera:'',cantidad_segunda:'',cantidad_mermas:''}); }} className="text-xs bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Clasificar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal clasificación */}
      {clasificando && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2"><CheckCircle className="text-green-500" /> Clasificar Lote #{clasificando}</h3>
            <form onSubmit={clasificarLote} className="space-y-4">
              {[['cantidad_primera', '1ra Calidad (uds)', 'text-green-600'], ['cantidad_segunda', '2da Calidad (uds)', 'text-yellow-600'], ['cantidad_mermas', 'Mermas (uds)', 'text-red-600']].map(([field, label, cls]) => (
                <div key={field}>
                  <label className={`block text-sm font-semibold ${cls} mb-1`}>{label}</label>
                  <input type="number" min="0" required value={clasData[field]} onChange={e => setClasData({...clasData, [field]: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setClasificando(null)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 bg-green-500 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-green-600">Guardar Clasificación</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {tab === 'clima' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Formulario clima solo si puede editar */}
          {puedeEditarProduccion && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold text-gray-800 mb-4">☁️ Registrar Condición Climática</h3>
              <form onSubmit={registrarClima} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Fecha</label>
                  <input type="date" required value={nuevoClima.fecha} onChange={e => setNuevoClima({...nuevoClima, fecha: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Condición</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Soleado','Lluvia','Nublado','Helada'].map(c => (
                      <button key={c} type="button" onClick={() => setNuevoClima({...nuevoClima, condicion: c})} className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${nuevoClima.condicion === c ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-gray-100 hover:border-gray-300'}`}>
                        {CLIMA_ICONS[c]} {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Temperatura (°C, opcional)</label>
                  <input type="number" step="0.1" value={nuevoClima.temperatura} onChange={e => setNuevoClima({...nuevoClima, temperatura: e.target.value})} placeholder="Ej: 12.5" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white py-2.5 rounded-xl font-semibold text-sm hover:opacity-90">
                  {loading ? 'Guardando...' : '💾 Registrar Clima'}
                </button>
              </form>
            </div>
          )}
          <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-6 ${!puedeEditarProduccion ? 'col-span-2' : ''}`}>
            <h3 className="font-bold text-gray-800 mb-4">Historial Climático</h3>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {climas.length === 0 && <p className="text-gray-400 text-sm text-center py-6">Sin registros aún</p>}
              {climas.map(c => (
                <div key={c.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  {CLIMA_ICONS[c.condicion]}
                  <span className="text-sm font-medium text-gray-700">{c.condicion}</span>
                  <span className="text-xs text-gray-400 ml-auto">{c.fecha}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
