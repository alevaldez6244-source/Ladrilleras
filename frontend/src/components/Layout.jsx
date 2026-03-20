import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRole } from '../hooks/useRole';
import { 
  Building2, LayoutDashboard, Factory, PackageSearch, 
  ShoppingCart, LogOut, Hexagon, ChevronDown, Menu, Shield
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const ALL_NAV = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, permiso: 'dashboard' },
  { name: 'Producción', path: '/produccion', icon: Factory, permiso: 'produccion' },
  { name: 'Inventario', path: '/inventario', icon: PackageSearch, permiso: 'inventario' },
  { name: 'Ventas', path: '/ventas', icon: ShoppingCart, permiso: 'ventas' },
];

const ROL_COLOR = {
  'Administrador Global': 'bg-purple-500',
  'Propietario': 'bg-blue-500',
  'Jefe de Planta': 'bg-orange-500',
  'Cajero': 'bg-green-500',
};

// Mock sub-entities for MVP selector (Admin/Propietario need to switch)
const CONTEXTOS = {
  FABRICAS: [
    { id: 1, nombre: 'Planta Norte' },
    { id: 2, nombre: 'Planta Sur' },
  ],
  OFICINAS: [
    { id: 1, nombre: 'Ventas Norte A' },
    { id: 2, nombre: 'Ventas Norte B' },
    { id: 3, nombre: 'Ventas Sur A' },
    { id: 4, nombre: 'Ventas Sur B' },
  ]
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { puedeVerProduccion, puedeVerInventario, puedeVerVentas, isAdmin, isPropietario } = useRole();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  const [empresaId] = useState(user?.empresa_id || 1);
  const [fabricaId, setFabricaId] = useState(() => localStorage.getItem('x-fabrica-id') || user?.fabrica_id || 1);
  const [oficinaId, setOficinaId] = useState(() => localStorage.getItem('x-oficina-id') || user?.oficina_id || 1);
  const [selectorOpen, setSelectorOpen] = useState(false);

  const isAdminOrOwner = isAdmin || isPropietario;

  // Filtrar módulos según rol del usuario
  const navItems = ALL_NAV.filter(item => {
    if (item.permiso === 'produccion') return puedeVerProduccion;
    if (item.permiso === 'inventario') return puedeVerInventario;
    if (item.permiso === 'ventas') return puedeVerVentas;
    return true; // dashboard siempre visible
  });

  useEffect(() => {
    if (user?.empresa_id && !localStorage.getItem('x-empresa-id')) localStorage.setItem('x-empresa-id', user.empresa_id);
    if (user?.fabrica_id && !localStorage.getItem('x-fabrica-id')) localStorage.setItem('x-fabrica-id', user.fabrica_id);
    if (user?.oficina_id && !localStorage.getItem('x-oficina-id')) localStorage.setItem('x-oficina-id', user.oficina_id);
  }, [user]);

  const handleContextChange = (type, id) => {
    if (type === 'fabrica') {
      setFabricaId(id);
      localStorage.setItem('x-fabrica-id', id);
    } else {
      setOficinaId(id);
      localStorage.setItem('x-oficina-id', id);
    }
    setSelectorOpen(false);
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className={`bg-dark-900 text-white transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-20'} flex flex-col shadow-2xl z-20`}>
        <div className="h-16 flex items-center justify-center border-b border-gray-800">
          <Hexagon className="w-8 h-8 text-teal-500" />
          {sidebarOpen && <span className="ml-3 font-bold tracking-wider text-lg">MVPLAD</span>}
        </div>
        
        <nav className="flex-1 py-6 flex flex-col gap-2 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-3 py-3 rounded-xl transition-all ${
                  isActive 
                  ? 'bg-gradient-to-r from-teal-500/20 to-emerald-500/10 text-teal-400 border border-teal-500/30' 
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                {sidebarOpen && <span className="ml-3 font-medium">{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <button 
            onClick={logout}
            className="flex items-center w-full px-3 py-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <LogOut className="w-5 h-5" />
            {sidebarOpen && <span className="ml-3 font-medium">Salir</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 z-10 sticky top-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-semibold text-gray-800 tracking-tight">
              {navItems.find(i => location.pathname.startsWith(i.path))?.name || 'Sistema Ladrillero'}
            </h1>
          </div>

          <div className="flex items-center gap-6">
            {/* Context Selectors */}
            {isAdminOrOwner && (
            <div className="flex gap-2">
              <div className="relative">
                 <button onClick={() => setSelectorOpen(selectorOpen === 'fabrica' ? false : 'fabrica')} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-gray-100">
                    <Factory className="w-4 h-4 text-orange-600"/> 
                    {CONTEXTOS.FABRICAS.find(f => f.id == fabricaId)?.nombre || 'Fábrica Activa'}
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                 </button>
                 {selectorOpen === 'fabrica' && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 origin-top-right z-50">
                      {CONTEXTOS.FABRICAS.map(f => (
                        <button key={f.id} onClick={() => handleContextChange('fabrica', f.id)} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-teal-50 hover:text-teal-700 font-medium">
                          {f.nombre}
                        </button>
                      ))}
                    </div>
                 )}
              </div>
              <div className="relative">
                 <button onClick={() => setSelectorOpen(selectorOpen === 'oficina' ? false : 'oficina')} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-gray-100">
                    <Building2 className="w-4 h-4 text-blue-600"/> 
                    {CONTEXTOS.OFICINAS.find(o => o.id == oficinaId)?.nombre || 'Oficina Activa'}
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                 </button>
                 {selectorOpen === 'oficina' && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 origin-top-right z-50">
                      {CONTEXTOS.OFICINAS.map(o => (
                        <button key={o.id} onClick={() => handleContextChange('oficina', o.id)} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 font-medium">
                          {o.nombre}
                        </button>
                      ))}
                    </div>
                 )}
              </div>
            </div>
            )}

            {/* User Profile */}
          <div className="flex items-center gap-3 pl-6 border-l border-gray-200">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-bold shadow-md ${ROL_COLOR[user?.rol?.nombre] || 'bg-teal-500'}`}>
              {user?.nombre_completo?.charAt(0) || 'U'}
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-semibold text-gray-700 leading-tight">{user?.nombre_completo || 'Usuario'}</p>
              <span className={`text-xs text-white font-bold px-2 py-0.5 rounded-full ${ROL_COLOR[user?.rol?.nombre] || 'bg-teal-500'}`}>{user?.rol?.nombre || 'Rol'}</span>
            </div>
          </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-6 relative">
          {children}
        </div>
      </main>
    </div>
  );
}
