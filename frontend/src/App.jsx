import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider } from './context/CatalogContext';
import { CartProvider } from './context/CartContext';
import PublicLayout from './PublicLayout';
import AuthLayout from './AuthLayout';
import ProtectedLayout from './ProtectedLayout';
import ProtectedRoutes from './ProtectedRoutes';

import HomePage from './pages/store/HomePage';
import ProductDetailPage from './pages/store/ProductDetailPage';
import SearchPage from './pages/store/SearchPage';
import CartPage from './pages/store/CartPage';
import WompiResultPage from './pages/store/WompiResultPage';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyRegistrationPage from './pages/auth/VerifyRegistrationPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import VerifyCodePage from './pages/auth/VerifyCodePage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

import AdminHomePage from './pages/admin/AdminHomePage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminInventoryPage from './pages/admin/AdminInventoryPage';
import AdminOffersPage from './pages/admin/AdminOffersPage';
import AdminSuppliersPage from './pages/admin/AdminSuppliersPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';

export default function App() {
  return (
    <AuthProvider>
      <CatalogProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Navigate to="/inicio" replace />} />

              <Route element={<PublicLayout />}>
                <Route path="/inicio" element={<HomePage />} />
                <Route path="/producto/:id" element={<ProductDetailPage />} />
                <Route path="/busqueda" element={<SearchPage />} />
                <Route path="/carrito" element={<CartPage />} />
                <Route path="/pago/wompi-resultado" element={<WompiResultPage />} />
              </Route>

              <Route element={<AuthLayout />}>
                <Route path="/autenticacion/iniciar-sesion" element={<LoginPage />} />
                <Route path="/autenticacion/registrarse" element={<RegisterPage />} />
                <Route path="/autenticacion/verificar-registro" element={<VerifyRegistrationPage />} />
                <Route path="/autenticacion/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/autenticacion/verify-code" element={<VerifyCodePage />} />
                <Route path="/autenticacion/reset-password" element={<ResetPasswordPage />} />
              </Route>

              <Route element={<ProtectedRoutes allowedRoles={['ROLE_ADMINISTRATOR']} />}>
                <Route element={<ProtectedLayout />}>
                  <Route path="/admin/inicio" element={<AdminHomePage />} />
                  <Route path="/admin/pedidos" element={<AdminOrdersPage />} />
                  <Route path="/admin/inventario" element={<AdminInventoryPage />} />
                  <Route path="/admin/ofertas" element={<AdminOffersPage />} />
                  <Route path="/admin/proveedores" element={<AdminSuppliersPage />} />
                  <Route path="/admin/usuarios" element={<AdminUsersPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/inicio" replace />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </CatalogProvider>
    </AuthProvider>
  );
}
