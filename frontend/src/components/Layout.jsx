import { useState } from 'react';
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

// Mock companies for MVP selector
const EMPRESAS_MOCK = [
  { id: 1, nombre: 'Ladrillera Sur' },
  { id: 2, nombre: 'Ladrillera Norte' },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { puedeVerProduccion, puedeVerInventario, puedeVerVentas, isAdmin, isPropietario } = useRole();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [empresaId, setEmpresaId] = useState(user?.empresa_id || 1);
  const [selectorOpen, setSelectorOpen] = useState(false);

  const isAdminOrOwner = isAdmin || isPropietario;

  // Filtrar módulos según rol del usuario
  const navItems = ALL_NAV.filter(item => {
    if (item.permiso === 'produccion') return puedeVerProduccion;
    if (item.permiso === 'inventario') return puedeVerInventario;
    if (item.permiso === 'ventas') return puedeVerVentas;
    return true; // dashboard siempre visible
  });

  const handleEmpresaChange = (id) => {
    setEmpresaId(id);
    localStorage.setItem('x-empresa-id', id);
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
            {/* Selector de Empresa Global Multi-Tenant */}
            <div className="relative">
              <button 
                onClick={() => isAdminOrOwner && setSelectorOpen(!selectorOpen)}
                className={`flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl transition-all ${isAdminOrOwner ? 'hover:bg-gray-100 hover:border-gray-300 cursor-pointer' : 'opacity-80 cursor-default'}`}
              >
                <Building2 className="w-4 h-4 text-teal-600" />
                <div className="flex flex-col items-start mr-2">
                  <span className="text-xs text-gray-500 font-medium leading-none mb-1">Empresa Activa</span>
                  <span className="text-sm font-bold text-gray-700 leading-none">
                    {EMPRESAS_MOCK.find(e => e.id === empresaId)?.nombre || 'Desconocida'}
                  </span>
                </div>
                {isAdminOrOwner && <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${selectorOpen ? 'rotate-180' : ''}`} />}
              </button>

              {selectorOpen && isAdminOrOwner && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-1 origin-top-right animate-in fade-in slide-in-from-top-2">
                  <div className="px-3 py-2 border-b border-gray-100 bg-gray-50/50">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Cambiar Entorno</p>
                  </div>
                  {EMPRESAS_MOCK.map((empresa) => (
                    <button
                      key={empresa.id}
                      className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${empresaId === empresa.id ? 'bg-teal-50 text-teal-700 font-medium' : 'text-gray-700 hover:bg-gray-50'}`}
                      onClick={() => handleEmpresaChange(empresa.id)}
                    >
                      {empresa.nombre}
                    </button>
                  ))}
                </div>
              )}
            </div>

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
