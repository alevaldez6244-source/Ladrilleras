import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { TrendingUp, Package, AlertTriangle, RefreshCw } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const empresaId = parseInt(localStorage.getItem('x-empresa-id') || user?.empresa_id || 1);
  const [data, setData] = useState({ ingresos_diarios: 0, produccion_diaria: 0, alertas_stock: [] });
  const [loading, setLoading] = useState(false);

  const cargar = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/dashboard?empresa_id=${empresaId}`);
      setData(res.data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Panel Gerencial</h2>
          <p className="text-sm text-gray-500 mt-0.5">Resumen del día de hoy</p>
        </div>
        <button onClick={cargar} disabled={loading} className="flex items-center gap-2 text-sm text-gray-500 hover:text-teal-600 border border-gray-200 px-4 py-2 rounded-xl hover:bg-gray-50 transition-all">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Actualizar
        </button>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-gradient-to-br from-teal-500 to-emerald-600 text-white p-6 rounded-2xl shadow-lg shadow-teal-500/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-teal-100 text-sm font-medium">Ingresos Diarios</span>
            <div className="bg-white/20 p-2 rounded-xl"><TrendingUp className="w-5 h-5" /></div>
          </div>
          <p className="text-3xl font-black">Bs. {data.ingresos_diarios.toFixed(2)}</p>
          <p className="text-teal-200 text-xs mt-1">Ventas registradas hoy</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white p-6 rounded-2xl shadow-lg shadow-blue-500/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-blue-100 text-sm font-medium">Producción Diaria</span>
            <div className="bg-white/20 p-2 rounded-xl"><Package className="w-5 h-5" /></div>
          </div>
          <p className="text-3xl font-black">{data.produccion_diaria.toLocaleString()}</p>
          <p className="text-blue-200 text-xs mt-1">Unidades clasificadas hoy</p>
        </div>

        <div className={`p-6 rounded-2xl shadow-lg text-white ${data.alertas_stock.length > 0 ? 'bg-gradient-to-br from-red-500 to-rose-600 shadow-red-500/20' : 'bg-gradient-to-br from-green-500 to-emerald-600 shadow-green-500/20'}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-white/80 text-sm font-medium">Alertas de Stock</span>
            <div className="bg-white/20 p-2 rounded-xl"><AlertTriangle className="w-5 h-5" /></div>
          </div>
          <p className="text-3xl font-black">{data.alertas_stock.length}</p>
          <p className="text-white/70 text-xs mt-1">{data.alertas_stock.length === 0 ? 'Todo en orden' : 'Productos bajo mínimo'}</p>
        </div>
      </div>

      {/* Alertas detalle */}
      {data.alertas_stock.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-5">
          <h3 className="font-bold text-red-700 mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Productos con Stock Crítico</h3>
          <div className="space-y-2">
            {data.alertas_stock.map(p => (
              <div key={p.id} className="flex items-center justify-between p-3 bg-red-50 rounded-xl">
                <span className="text-sm font-medium text-gray-800">{p.nombre}</span>
                <div className="text-right">
                  <span className="text-sm font-bold text-red-600">{p.stock_actual} uds</span>
                  <span className="text-xs text-gray-400 ml-2">(mín: {p.stock_minimo})</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accesos rápidos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { href: '/produccion', label: 'Registrar Lote', desc: 'Iniciar quemado o clasificar', emoji: '🔥' },
          { href: '/inventario', label: 'Ver Inventario', desc: 'Productos y ajustes de stock', emoji: '📦' },
          { href: '/ventas', label: 'Nueva Venta', desc: 'Registrar venta o flete', emoji: '🛒' },
        ].map(a => (
          <a key={a.href} href={a.href} className="block bg-white border border-gray-100 rounded-2xl p-5 hover:border-teal-300 hover:shadow-md transition-all group">
            <div className="text-3xl mb-3">{a.emoji}</div>
            <p className="font-bold text-gray-800 group-hover:text-teal-600 transition-colors">{a.label}</p>
            <p className="text-sm text-gray-400 mt-1">{a.desc}</p>
          </a>
        ))}
      </div>
    </div>
  );
}
