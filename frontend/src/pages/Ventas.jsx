import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRole } from '../hooks/useRole';
import api from '../services/api';
import { ShoppingCart, Plus, Truck, CreditCard, Banknote, Trash2, Eye } from 'lucide-react';

export default function Ventas() {
  const { user } = useAuth();
  const { puedeCrearVentas, isPropietario } = useRole();
  const empresaId = parseInt(localStorage.getItem('x-empresa-id') || user?.empresa_id || 1);
  const oficinaId = parseInt(localStorage.getItem('x-oficina-id') || user?.oficina_id || 1);
  const fabricaId = parseInt(localStorage.getItem('x-fabrica-id') || user?.fabrica_id || 1);

  // Propietario solo ve historial por default
  const [tab, setTab] = useState(isPropietario ? 'historial' : 'nueva_venta');
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  // Formulario venta
  const [detalles, setDetalles] = useState([]);
  const [clienteId, setClienteId] = useState('');
  const [tipoPago, setTipoPago] = useState('CONTADO');
  const [tieneFlete, setTieneFlete] = useState(false);
  const [flete, setFlete] = useState({ nombre_chofer: '', placa_vehiculo: '', costo_flete: '' });

  // Formulario cliente
  const [showCliente, setShowCliente] = useState(false);
  const [nuevoCliente, setNuevoCliente] = useState({ nombre: '', telefono: '', documento: '' });

  const fetchData = async () => {
    const [p, c, v] = await Promise.all([
      api.get(`/inventario/productos?fabrica_id=${fabricaId}`),
      api.get(`/ventas/clientes?empresa_id=${empresaId}`),
      api.get(`/ventas/ventas?oficina_id=${oficinaId}`),
    ]);
    setProductos(p.data);
    setClientes(c.data);
    setVentas(v.data);
  };

  useEffect(() => { fetchData(); }, []);

  const agregarDetalle = () => {
    setDetalles([...detalles, { producto_id: '', cantidad: '', precio_unitario: '', _nombre: '' }]);
  };

  const updateDetalle = (idx, field, value) => {
    const updated = [...detalles];
    updated[idx][field] = value;
    if (field === 'producto_id') {
      const p = productos.find(p => p.id === parseInt(value));
      if (p) { updated[idx].precio_unitario = p.precio_base; updated[idx]._nombre = p.nombre; }
    }
    setDetalles(updated);
  };

  const removeDetalle = (idx) => setDetalles(detalles.filter((_, i) => i !== idx));

  const total = detalles.reduce((sum, d) => sum + (parseFloat(d.cantidad || 0) * parseFloat(d.precio_unitario || 0)), 0) + (tieneFlete ? parseFloat(flete.costo_flete || 0) : 0);

  const registrarVenta = async (e) => {
    e.preventDefault();
    if (detalles.length === 0) { setMsg('Agrega al menos un producto'); return; }
    setLoading(true);
    try {
      await api.post('/ventas/ventas', {
        oficina_id: oficinaId,
        cliente_id: clienteId ? parseInt(clienteId) : null,
        tipo_pago: tipoPago,
        detalles: detalles.map(d => ({ producto_id: parseInt(d.producto_id), cantidad: parseFloat(d.cantidad), precio_unitario: parseFloat(d.precio_unitario) })),
        tiene_flete: tieneFlete,
        nombre_chofer: tieneFlete ? flete.nombre_chofer : null,
        placa_vehiculo: tieneFlete ? flete.placa_vehiculo : null,
        costo_flete: tieneFlete ? parseFloat(flete.costo_flete || 0) : 0,
      });
      setMsg('Venta registrada exitosamente');
      setDetalles([]);
      setClienteId('');
      setTipoPago('CONTADO');
      setTieneFlete(false);
      setFlete({ nombre_chofer: '', placa_vehiculo: '', costo_flete: '' });
      fetchData();
    } catch (err) {
      setMsg('Error al registrar venta: ' + (err.response?.data?.detail || 'Error desconocido'));
    }
    setLoading(false);
  };

  const crearCliente = async (e) => {
    e.preventDefault();
    try {
      await api.post('/ventas/clientes', { ...nuevoCliente, empresa_id: empresaId });
      setMsg('Cliente creado');
      setShowCliente(false);
      setNuevoCliente({ nombre: '', telefono: '', documento: '' });
      fetchData();
    } catch { setMsg('Error al crear cliente'); }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {msg && <div className={`px-4 py-3 rounded-xl text-sm font-medium ${msg.includes('Error') ? 'bg-red-50 border border-red-200 text-red-800' : 'bg-teal-50 border border-teal-200 text-teal-800'}`}>{msg} <button className="ml-2" onClick={() => setMsg('')}>✕</button></div>}

      {isPropietario && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <Eye className="w-4 h-4 shrink-0" /> <span><strong>Modo consulta:</strong> Puedes revisar el historial de ventas y la lista de clientes, pero no registrar nuevas ventas.</span>
        </div>
      )}

      <div className="flex gap-2">
        {!isPropietario && (
          <button onClick={() => setTab('nueva_venta')} className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition-all ${tab === 'nueva_venta' ? 'bg-teal-500 text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
            🛒 Nueva Venta
          </button>
        )}
        <button onClick={() => setTab('historial')} className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition-all ${tab === 'historial' ? 'bg-teal-500 text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
          📋 Historial
        </button>
        <button onClick={() => setTab('clientes')} className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition-all ${tab === 'clientes' ? 'bg-teal-500 text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
          👥 Clientes
        </button>
      </div>

      {tab === 'nueva_venta' && (
        <form onSubmit={registrarVenta} className="space-y-5">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><ShoppingCart className="text-teal-500" /> Punto de Venta</h3>

            {/* Cliente y tipo de pago */}
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Cliente (opcional)</label>
                <select value={clienteId} onChange={e => setClienteId(e.target.value)} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
                  <option value="">Cliente Público / Contado</option>
                  {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Tipo de Pago</label>
                <div className="flex gap-2">
                  {[['CONTADO', 'Al Contado', Banknote], ['CREDITO', 'A Crédito', CreditCard]].map(([val, label, Icon]) => (
                    <button key={val} type="button" onClick={() => setTipoPago(val)} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${tipoPago === val ? (val === 'CONTADO' ? 'border-green-500 bg-green-50 text-green-700' : 'border-yellow-500 bg-yellow-50 text-yellow-700') : 'border-gray-200 text-gray-500'}`}>
                      <Icon className="w-4 h-4" /> {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Detalles de productos */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-600">Productos</label>
                <button type="button" onClick={agregarDetalle} className="flex items-center gap-1 text-xs bg-teal-100 hover:bg-teal-200 text-teal-700 px-3 py-1.5 rounded-lg font-medium">
                  <Plus className="w-3 h-3" /> Agregar Producto
                </button>
              </div>
              {detalles.length === 0 && <div className="border-2 border-dashed border-gray-200 rounded-xl py-8 text-center text-gray-400 text-sm">Haz clic en "Agregar Producto" para comenzar</div>}
              <div className="space-y-3">
                {detalles.map((det, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-3 rounded-xl">
                    <div className="col-span-5">
                      <select required value={det.producto_id} onChange={e => updateDetalle(idx, 'producto_id', e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white">
                        <option value="">Selecciona producto</option>
                        {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} (Stock: {p.stock_actual})</option>)}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <input type="number" step="0.01" min="0.01" required placeholder="Cantidad" value={det.cantidad} onChange={e => updateDetalle(idx, 'cantidad', e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white" />
                    </div>
                    <div className="col-span-3">
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">Bs.</span>
                        <input type="number" step="0.01" min="0" required placeholder="Precio" value={det.precio_unitario} onChange={e => updateDetalle(idx, 'precio_unitario', e.target.value)} className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white" />
                      </div>
                    </div>
                    <div className="col-span-1 text-sm font-bold text-gray-700 text-center">
                      {((parseFloat(det.cantidad||0) * parseFloat(det.precio_unitario||0))).toFixed(0)}
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button type="button" onClick={() => removeDetalle(idx)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Flete */}
            <div className="border-t border-gray-100 pt-4">
              <label className="flex items-center gap-3 cursor-pointer mb-4">
                <input type="checkbox" checked={tieneFlete} onChange={e => setTieneFlete(e.target.checked)} className="w-4 h-4 rounded accent-teal-500" />
                <span className="flex items-center gap-2 text-sm font-medium text-gray-700"><Truck className="w-4 h-4 text-gray-500" /> Incluir servicio de flete/entrega</span>
              </label>
              {tieneFlete && (
                <div className="grid grid-cols-3 gap-3 bg-blue-50 p-4 rounded-xl">
                  <div>
                    <label className="block text-xs font-medium text-blue-700 mb-1">Nombre del Chofer</label>
                    <input required value={flete.nombre_chofer} onChange={e => setFlete({...flete, nombre_chofer: e.target.value})} placeholder="Ej: Juan Pérez" className="w-full border border-blue-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-blue-700 mb-1">Placa del Vehículo</label>
                    <input required value={flete.placa_vehiculo} onChange={e => setFlete({...flete, placa_vehiculo: e.target.value})} placeholder="Ej: ABC-123" className="w-full border border-blue-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-blue-700 mb-1">Costo Flete (Bs.)</label>
                    <input type="number" step="0.50" value={flete.costo_flete} onChange={e => setFlete({...flete, costo_flete: e.target.value})} placeholder="0.00" className="w-full border border-blue-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white" />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Total y botón */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total a pagar</p>
              <p className="text-3xl font-black text-gray-800">Bs. {total.toFixed(2)}</p>
              {tipoPago === 'CREDITO' && <p className="text-xs text-yellow-600 font-medium mt-1">⚠️ Se registrará como Cuenta por Cobrar</p>}
            </div>
            <button type="submit" disabled={loading || detalles.length === 0} className="bg-gradient-to-r from-teal-500 to-emerald-500 text-white px-8 py-4 rounded-2xl font-bold text-base hover:opacity-90 disabled:opacity-50 shadow-lg shadow-teal-500/25">
              {loading ? 'Guardando...' : '✅ Registrar Venta'}
            </button>
          </div>
        </form>
      )}

      {tab === 'historial' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>{['#', 'Tipo Pago', 'Total', 'Pendiente', 'Flete'].map(h => <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {ventas.length === 0 && <tr><td colSpan={5} className="text-center py-10 text-gray-400">Sin ventas aún</td></tr>}
              {ventas.map(v => (
                <tr key={v.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-medium text-gray-500">#{v.id}</td>
                  <td className="px-5 py-4"><span className={`text-xs font-bold px-2 py-1 rounded-full ${v.tipo_pago === 'CONTADO' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{v.tipo_pago}</span></td>
                  <td className="px-5 py-4 font-bold text-gray-800">Bs. {v.total?.toFixed(2)}</td>
                  <td className={`px-5 py-4 font-bold ${v.saldo_pendiente > 0 ? 'text-red-500' : 'text-green-600'}`}>{v.saldo_pendiente > 0 ? `Bs. ${v.saldo_pendiente?.toFixed(2)}` : '✓ Pagado'}</td>
                  <td className="px-5 py-4 text-gray-500">{v.tiene_flete ? '🚛 Sí' : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'clientes' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowCliente(true)} className="flex items-center gap-2 bg-teal-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-teal-600"><Plus className="w-4 h-4" /> Nuevo Cliente</button>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>{['Nombre', 'Teléfono', 'Documento'].map(h => <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {clientes.length === 0 && <tr><td colSpan={3} className="text-center py-10 text-gray-400">Sin clientes registrados</td></tr>}
                {clientes.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-800">{c.nombre}</td>
                    <td className="px-5 py-4 text-gray-500">{c.telefono || '-'}</td>
                    <td className="px-5 py-4 text-gray-500">{c.documento || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal nuevo cliente */}
      {showCliente && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
            <h3 className="font-bold text-lg text-gray-800 mb-4">Nuevo Cliente</h3>
            <form onSubmit={crearCliente} className="space-y-4">
              <input required placeholder="Nombre completo" value={nuevoCliente.nombre} onChange={e => setNuevoCliente({...nuevoCliente, nombre: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              <input placeholder="Teléfono (opcional)" value={nuevoCliente.telefono} onChange={e => setNuevoCliente({...nuevoCliente, telefono: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              <input placeholder="NIT / CI (opcional)" value={nuevoCliente.documento} onChange={e => setNuevoCliente({...nuevoCliente, documento: e.target.value})} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCliente(false)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm">Cancelar</button>
                <button type="submit" className="flex-1 bg-teal-500 text-white py-2.5 rounded-xl text-sm font-semibold">Guardar Cliente</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
