import { useAuth } from '../context/AuthContext';

// Roles del sistema
const ROLES = {
  ADMIN: 'Administrador Global',
  PROPIETARIO: 'Propietario',
  JEFE_PLANTA: 'Jefe de Planta',
  CAJERO: 'Cajero',
};

export function useRole() {
  const { user } = useAuth();
  const rolNombre = user?.rol?.nombre || '';

  const is = (rol) => rolNombre === rol;

  return {
    rolNombre,
    isAdmin: is(ROLES.ADMIN),
    isPropietario: is(ROLES.PROPIETARIO),
    isJefePlanta: is(ROLES.JEFE_PLANTA),
    isCajero: is(ROLES.CAJERO),

    // Permisos por módulo
    puedeVerDashboard: true, // todos excepto cajero (manejado en redirect)
    puedeVerProduccion: is(ROLES.ADMIN) || is(ROLES.JEFE_PLANTA),
    puedeEditarProduccion: is(ROLES.ADMIN) || is(ROLES.JEFE_PLANTA),
    puedeVerInventario: is(ROLES.ADMIN) || is(ROLES.PROPIETARIO) || is(ROLES.JEFE_PLANTA),
    puedeEditarInventario: is(ROLES.ADMIN) || is(ROLES.JEFE_PLANTA),
    puedeVerVentas: is(ROLES.ADMIN) || is(ROLES.PROPIETARIO) || is(ROLES.CAJERO),
    puedeCrearVentas: is(ROLES.ADMIN) || is(ROLES.CAJERO),
  };
}

export { ROLES };
