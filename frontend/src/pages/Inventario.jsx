import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRole } from '../hooks/useRole';
import api from '../services/api';
import { Plus, Package, ArrowUpDown, AlertTriangle, Eye } from 'lucide-react';

const CATEGORIAS = ['LADRILLO', 'AGREGADO'];
const UNIDADES = ['UNIDAD', 'METRO_CUBICO', 'VOLQUETA', 'TONELADA'];
const UNIDAD_LABEL = { UNIDAD: 'Unidades', METRO_CUBICO: 'm³', VOLQUETA: 'Volquetas', TONELADA: 'Toneladas' };

export default function Inventario() {
  const { user } = useAuth();
  const { puedeEditarInventario } = useRole();
  const empresaId = parseInt(localStorage.getItem('x-empresa-id') || user?.empresa_id || 1);

  const [tab, setTab] = useState('productos');
  const [productos, setProductos] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showAjuste, setShowAjuste] = useState(null);

  const [prod, setProd] = useState({ nombre: '', categoria: 'LADRILLO', unidad_medida: 'UNIDAD', precio_base: '', stock_actual: '', stock_minimo: '' });
  const [ajuste, setAjuste] = useState({ cantidad: '', motivo: '' });

  const fetchData = async () => {
    const [p, m] = await Promise.all([
      api.get(`/inventario/productos?empresa_id=${empresaId}`),
      api.get(`/inventario/movimientos?empresa_id=${empresaId}`),
    ]);
    setProductos(p.data);
    setMovimientos(m.data);
  };

  useEffect(() => { fetchData(); }, []);

  const crearProducto = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/inventario/productos', { ...prod, empresa_id: empresaId, precio_base: parseFloat(prod.precio_base), stock_actual: parseFloat(prod.stock_actual||0), stock_minimo: parseFloat(prod.stock_minimo||0) });
      setMsg('Producto creado');
      setShowForm(false);
      setProd({ nombre: '', categoria: 'LADRILLO', unidad_medida: 'UNIDAD', precio_base: '', stock_actual: '', stock_minimo: '' });
      fetchData();
    } catch { setMsg('Error al crear producto'); }
    setLoading(false);
  };

  const hacerAjuste = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/inventario/ajuste', { empresa_id: empresaId, producto_id: showAjuste, cantidad: parseFloat(ajuste.cantidad), motivo: ajuste.motivo });
      setMsg('Ajuste aplicado');
      setShowAjuste(null);
      setAjuste({ cantidad: '', motivo: '' });
      fetchData();
    } catch { setMsg('Error al ajustar'); }
    setLoading(false);
  };

  const alertas = productos.filter(p => p.stock_actual <= p.stock_minimo);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {msg && <div className="bg-teal-50 border border-teal-200 text-teal-800 px-4 py-3 rounded-xl text-sm font-medium">{msg} <button className="ml-2" onClick={() => setMsg('')}>✕</button></div>}

      {!puedeEditarInventario && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <Eye className="w-4 h-4 shrink-0" /> <span><strong>Modo visualización:</strong> Tu rol te permite ver el inventario pero no modificarlo.</span>
        </div>
      )}

      {alertas.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3 items-start">
          <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-bold text-red-700">⚠️ Stock bajo en {alertas.length} producto(s)</p>
            <p className="text-xs text-red-600">{alertas.map(a => a.nombre).join(', ')}</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {['productos', 'movimientos'].map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition-all ${tab === t ? 'bg-teal-500 text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {t === 'productos' ? '📦 Productos' : '📋 Movimientos'}
            </button>
          ))}
        </div>
        {tab === 'productos' && puedeEditarInventario && <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-teal-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-teal-600"><Plus className="w-4 h-4" /> Nuevo Producto</button>}
      </div>

      {tab === 'productos' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Producto', 'Categoría', 'Precio Base', 'Stock', 'Mínimo', 'Acciones'].map(h => <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {productos.length === 0 && <tr><td colSpan={6} className="text-center py-10 text-gray-400">No hay productos. Crea el primero.</td></tr>}
              {productos.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-medium text-gray-800">{p.nombre}</td>
                  <td className="px-5 py-4"><span className={`text-xs font-bold px-2 py-1 rounded-full ${p.categoria === 'LADRILLO' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>{p.categoria}</span></td>
                  <td className="px-5 py-4 text-gray-600">Bs. {p.precio_base.toFixed(2)}</td>
                  <td className={`px-5 py-4 font-bold ${p.stock_actual <= p.stock_minimo ? 'text-red-500' : 'text-gray-800'}`}>{p.stock_actual} {UNIDAD_LABEL[p.unidad_medida]}</td>
                  <td className="px-5 py-4 text-gray-400">{p.stock_minimo}</td>
                  {puedeEditarInventario && (
                    <td className="px-5 py-4">
                      <button onClick={() => setShowAjuste(p.id)} className="flex items-center gap-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg">
                        <ArrowUpDown className="w-3 h-3" /> Ajustar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'movimientos' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['Tipo', 'Cantidad', 'Motivo', 'Producto'].map(h => <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {movimientos.length === 0 && <tr><td colSpan={4} className="text-center py-10 text-gray-400">Sin movimientos aún</td></tr>}
              {movimientos.map(m => (
                <tr key={m.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3"><span className={`text-xs font-bold px-2 py-1 rounded-full ${m.tipo === 'VENTA' ? 'bg-red-100 text-red-700' : m.tipo === 'INGRESO' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{m.tipo}</span></td>
                  <td className={`px-5 py-3 font-bold ${m.cantidad < 0 ? 'text-red-500' : 'text-green-600'}`}>{m.cantidad > 0 ? '+' : ''}{m.cantidad}</td>
                  <td className="px-5 py-3 text-gray-600">{m.motivo || '-'}</td>
                  <td className="px-5 py-3 text-gray-500">ID: {m.producto_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Crear Producto */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-lg">
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2"><Package className="text-teal-500" /> Nuevo Producto</h3>
            <form onSubmit={crearProducto} className="space-y-4">
              <input required placeholder="Nombre del producto (ej: Ladrillo 6 Huecos)" value={prod.nombre} onChange={e => setProd({...prod, nombre: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Categoría</label>
                  <select value={prod.categoria} onChange={e => setProd({...prod, categoria: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
                    {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Unidad de medida</label>
                  <select value={prod.unidad_medida} onChange={e => setProd({...prod, unidad_medida: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
                    {UNIDADES.map(u => <option key={u} value={u}>{UNIDAD_LABEL[u]}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Precio Base (Bs.)</label>
                  <input type="number" step="0.01" required value={prod.precio_base} onChange={e => setProd({...prod, precio_base: e.target.value})} placeholder="0.00" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Stock Inicial</label>
                  <input type="number" step="0.1" value={prod.stock_actual} onChange={e => setProd({...prod, stock_actual: e.target.value})} placeholder="0" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Stock Mínimo</label>
                  <input type="number" step="0.1" value={prod.stock_minimo} onChange={e => setProd({...prod, stock_minimo: e.target.value})} placeholder="0" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 bg-teal-500 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-teal-600">Guardar Producto</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ajuste */}
      {showAjuste && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2"><ArrowUpDown className="text-yellow-500" /> Ajuste de Stock</h3>
            <p className="text-sm text-gray-500 mb-4">Usa valores positivos para ingresos y negativos para salidas.</p>
            <form onSubmit={hacerAjuste} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Cantidad (+ ingreso / - salida)</label>
                <input type="number" step="0.01" required value={ajuste.cantidad} onChange={e => setAjuste({...ajuste, cantidad: e.target.value})} placeholder="Ej: 500 o -100" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Motivo del ajuste</label>
                <input required value={ajuste.motivo} onChange={e => setAjuste({...ajuste, motivo: e.target.value})} placeholder="Ej: Conteo físico, rotura, merma..." className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAjuste(null)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 bg-yellow-500 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-yellow-600">Aplicar Ajuste</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
