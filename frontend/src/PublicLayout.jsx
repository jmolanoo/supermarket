import { Link, Outlet } from 'react-router-dom';
import { useCart } from './context/CartContext';
import Navbar from './components/common/Navbar';
import Footer from './components/home/Footer';
import Modal from './components/common/Modal';

export default function PublicLayout() {
  const { loginPromptOpen, setLoginPromptOpen } = useCart();

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1">
        <Outlet />
      </main>
      <Footer />

      <Modal
        open={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
        title="Inicia sesión"
      >
        <div className="text-center py-2">
          <i className="bi bi-bag-heart fs-1 mb-3 d-block" style={{ color: 'var(--brand-forest)' }} />
          <p className="mb-3">Debes iniciar sesión para agregar productos al carrito o realizar compras.</p>
          <Link
            to="/autenticacion/iniciar-sesion"
            className="btn btn-primary rounded-4 px-4"
            onClick={() => setLoginPromptOpen(false)}
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </Modal>
    </div>
  );
}
