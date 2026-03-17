import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Produccion from './pages/Produccion';
import Inventario from './pages/Inventario';
import Ventas from './pages/Ventas';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';


function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route 
        path="/dashboard" 
        element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} 
      />
      <Route 
        path="/produccion" 
        element={<ProtectedRoute><Layout><Produccion /></Layout></ProtectedRoute>} 
      />
      <Route 
        path="/inventario" 
        element={<ProtectedRoute><Layout><Inventario /></Layout></ProtectedRoute>} 
      />
      <Route 
        path="/ventas" 
        element={<ProtectedRoute><Layout><Ventas /></Layout></ProtectedRoute>} 
      />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
