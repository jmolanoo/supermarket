import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function AdminSidebar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/inicio?logout=1');
  };

  return (
    <aside className="d-flex flex-column sidebar-beautified text-white vh-100 p-3 sidebar">
      <div className="d-flex align-items-center justify-content-center mb-4 pt-2">
        <Link to="/inicio" className="d-flex align-items-center gap-2 text-decoration-none">
          <img src="/images/logo.png" alt="Supermarket" height="40" className="brand-logo-img" />
          <span className="brand-wordmark brand-wordmark--light">Supermarket</span>
        </Link>
      </div>

      <nav className="nav flex-column gap-1 mb-auto">
        <NavLink
          to="/admin/inicio"
          className={({ isActive }) =>
            `nav-link sidebar-nav-link d-flex align-items-center px-3 py-2 ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-graph-up-arrow fs-5" />
          <span className="ms-2">Dashboard</span>
        </NavLink>
        <NavLink
          to="/admin/pedidos"
          className={({ isActive }) =>
            `nav-link sidebar-nav-link d-flex align-items-center px-3 py-2 ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-receipt fs-5" />
          <span className="ms-2">Pedidos</span>
        </NavLink>
        <NavLink
          to="/admin/inventario"
          className={({ isActive }) =>
            `nav-link sidebar-nav-link d-flex align-items-center px-3 py-2 ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-box-seam-fill fs-5" />
          <span className="ms-2">Inventario</span>
        </NavLink>
        <NavLink
          to="/admin/ofertas"
          className={({ isActive }) =>
            `nav-link sidebar-nav-link d-flex align-items-center px-3 py-2 ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-tag-fill fs-5" />
          <span className="ms-2">Ofertas</span>
        </NavLink>
        <NavLink
          to="/admin/proveedores"
          className={({ isActive }) =>
            `nav-link sidebar-nav-link d-flex align-items-center px-3 py-2 ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-truck fs-5" />
          <span className="ms-2">Proveedores</span>
        </NavLink>
        <NavLink
          to="/admin/usuarios"
          className={({ isActive }) =>
            `nav-link sidebar-nav-link d-flex align-items-center px-3 py-2 ${isActive ? 'active' : ''}`
          }
        >
          <i className="bi bi-people-fill fs-5" />
          <span className="ms-2">Usuarios</span>
        </NavLink>
      </nav>

      <div className="dropend position-relative">
        <button
          type="button"
          className="btn btn-light dropdown-toggle d-flex align-items-center rounded-4 bg-white w-100"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <i className="bi bi-person-circle fs-4 me-2" />
          <span className="fw-semibold text-truncate">{user?.name || 'Administrador'}</span>
        </button>

        {menuOpen && (
          <ul
            className="dropdown-menu show shadow border-0 bg-white rounded-4 mb-2"
            style={{ position: 'absolute', bottom: '100%', left: 0, width: '100%' }}
          >
            <li>
              <Link
                to="/inicio"
                className="dropdown-item d-flex align-items-center"
                onClick={() => setMenuOpen(false)}
              >
                <i className="bi bi-shop me-2" /> Ver tienda
              </Link>
            </li>
            <li>
              <button
                type="button"
                className="dropdown-item d-flex align-items-center"
                onClick={handleLogout}
              >
                <i className="bi bi-box-arrow-right me-2" /> Cerrar sesión
              </button>
            </li>
          </ul>
        )}
      </div>
    </aside>
  );
}
