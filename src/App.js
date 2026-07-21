import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

// Auth Pages
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';

// Admin Pages
import AdminLayout from './pages/Admin/AdminLayout';
import AdminOverview from './pages/Admin/AdminOverview';
import AdminProducts from './pages/Admin/AdminProducts';
import AdminSell from './pages/Admin/AdminSell';
import AdminRevenue from './pages/Admin/AdminRevenue';
import AdminReports from './pages/Admin/AdminReports';
import AdminBottles from './pages/Admin/AdminBottles';
import AdminBroadcast from './pages/Admin/AdminBroadcast';
import AdminCustomers from './pages/Admin/AdminCustomers';

// Customer Pages
import CustomerLayout from './pages/Customer/CustomerLayout';
import CustomerDashboard from './pages/Customer/CustomerDashboard';
import CustomerProfile from './pages/Customer/CustomerProfile';

// Shared
import LoadingSpinner from './components/LoadingSpinner';
import InstallPWA from './components/InstallPWA';

const ProtectedRoute = ({ children, allowedRole }) => {
  const { isAuthenticated, userRole, loadingAuth } = useAuth();

  if (loadingAuth) return <LoadingSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRole && userRole !== allowedRole) {
    return <Navigate to={userRole === 'admin' ? '/admin' : '/dashboard'} replace />;
  }
  return children;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated, userRole, loadingAuth } = useAuth();
  if (loadingAuth) return <LoadingSpinner />;
  if (isAuthenticated) {
    return <Navigate to={userRole === 'admin' ? '/admin' : '/dashboard'} replace />;
  }
  return children;
};

const RootRedirect = () => {
  const { isAuthenticated, userRole, loadingAuth } = useAuth();
  if (loadingAuth) return <LoadingSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={userRole === 'admin' ? '/admin' : '/dashboard'} replace />;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Root */}
      <Route path="/" element={<RootRedirect />} />

      {/* Auth */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />

      {/* Customer */}
      <Route path="/dashboard" element={
        <ProtectedRoute allowedRole="customer">
          <CustomerLayout><CustomerDashboard /></CustomerLayout>
        </ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute allowedRole="customer">
          <CustomerLayout><CustomerProfile /></CustomerLayout>
        </ProtectedRoute>
      } />

      {/* Admin */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRole="admin">
          <AdminLayout><AdminOverview /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/products" element={
        <ProtectedRoute allowedRole="admin">
          <AdminLayout><AdminProducts /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/sell" element={
        <ProtectedRoute allowedRole="admin">
          <AdminLayout><AdminSell /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/revenue" element={
        <ProtectedRoute allowedRole="admin">
          <AdminLayout><AdminRevenue /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/reports" element={
        <ProtectedRoute allowedRole="admin">
          <AdminLayout><AdminReports /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/bottles" element={
        <ProtectedRoute allowedRole="admin">
          <AdminLayout><AdminBottles /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/broadcast" element={
        <ProtectedRoute allowedRole="admin">
          <AdminLayout><AdminBroadcast /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/customers" element={
        <ProtectedRoute allowedRole="admin">
          <AdminLayout><AdminCustomers /></AdminLayout>
        </ProtectedRoute>
      } />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: '14px',
                fontWeight: '600',
              },
              success: { iconTheme: { primary: '#10B981', secondary: '#fff' } },
              error: { iconTheme: { primary: '#FF5A5F', secondary: '#fff' } },
            }}
          />
          <AppRoutes />
          <InstallPWA />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
