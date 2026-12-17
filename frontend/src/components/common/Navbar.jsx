import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { useCart } from '../../context/CartContext';
import { searchCatalogRequest } from '../../api/catalog';
import { formatCurrency, onImageError } from '../../utils/formatCurrency';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { categories, rawQuery, setRawQuery } = useCatalog();
  const { cartCount } = useCart();

  const [searchInput, setSearchInput] = useState(rawQuery || '');
  const [previewItems, setPreviewItems] = useState([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const searchWrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    setSearchInput(rawQuery || '');
  }, [rawQuery]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target)) {
        setPreviewOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setPreviewOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    const cleaned = searchInput.trim();
    if (cleaned.length < 2) {
      setPreviewItems([]);
      setPreviewLoading(false);
      return undefined;
    }

    let active = true;
    setPreviewLoading(true);
    const timer = setTimeout(() => {
      searchCatalogRequest({ q: cleaned })
        .then(({ data }) => {
          if (!active) return;
          setPreviewItems((data.items || []).slice(0, 6));
          setPreviewOpen(true);
        })
        .catch(() => {
          if (active) setPreviewItems([]);
        })
        .finally(() => {
          if (active) setPreviewLoading(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchInput]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const cleaned = searchInput.trim();
    setPreviewOpen(false);
    setRawQuery(cleaned);
    navigate(
      cleaned ? `/busqueda?q=${encodeURIComponent(cleaned)}` : '/busqueda'
    );
  };

  const handleLogout = async () => {
    await logout();
    setDrawerOpen(false);
    navigate('/inicio?logout=1');
  };

  return (
    <>
      <nav className="navbar navbar-expand-lg navbar-light bg-primary supermarket-navbar shadow-sm py-2">
        <div className="container">
          <Link className="navbar-brand d-flex align-items-center" to="/inicio">
            <img src="/images/logo.png" alt="Supermarket" height="42" className="brand-logo-img" />
            <span className="brand-wordmark ms-2">Supermarket</span>
          </Link>

          <div ref={searchWrapRef} className="search-wrapper navbar-search-wrap mx-auto">
            <form className="d-flex" onSubmit={handleSearchSubmit}>
              <input
                className="form-control me-2 rounded-pill border-0 shadow-sm px-3"
                type="search"
                name="q"
                autoComplete="off"
                value={searchInput}
                onFocus={() => {
                  if (previewItems.length > 0 && searchInput.trim().length >= 2) {
                    setPreviewOpen(true);
                  }
                }}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar productos, categorías..."
                aria-label="Buscar"
              />
              <button className="btn btn-secondary shadow-sm" type="submit" aria-label="Buscar">
                <i className="bi bi-search" />
              </button>
            </form>

            {previewOpen && searchInput.trim().length >= 2 && (
              <div className="search-preview-dropdown">
                {previewLoading ? (
                  <div className="p-3 text-center text-muted small">
                    <span className="spinner-border spinner-border-sm me-2" />
                    Buscando productos similares...
                  </div>
                ) : previewItems.length === 0 ? (
                  <div className="p-3 text-center text-muted small">
                    Sin coincidencias para "{searchInput.trim()}"
                  </div>
                ) : (
                  <>
                    {previewItems.map((item) => (
                      <Link
                        key={item.id}
                        to={`/producto/${item.id}`}
                        className="search-preview-item"
                        onClick={() => setPreviewOpen(false)}
                      >
                        <img
                          src={item.image}
                          onError={onImageError}
                          alt={item.name}
                          className="search-preview-thumb"
                        />
                        <div className="flex-grow-1 min-w-0">
                          <div className="fw-semibold text-truncate">{item.name}</div>
                          <small className="text-muted">
                            {item.categoryName} · {item.defaultSize}
                          </small>
                        </div>
                        <div className="fw-bold text-nowrap ms-2">
                          {formatCurrency(item.offerPrice ?? item.price)}
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      className="btn btn-light w-100 rounded-0 fw-semibold py-2 small"
                      onClick={handleSearchSubmit}
                    >
                      Ver todos los resultados <i className="bi bi-arrow-right ms-1" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="d-flex align-items-center">
            <Link
              to="/carrito"
              className="btn btn-secondary me-2 position-relative shadow-sm"
              aria-label="Carrito"
            >
              <i className="bi bi-cart" />
              {cartCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {cartCount}
                </span>
              )}
            </Link>

            <button
              className="btn btn-secondary shadow-sm"
              type="button"
              aria-label="Menú"
              onClick={() => setDrawerOpen(true)}
            >
              <i className="bi bi-list" />
            </button>
          </div>
        </div>
      </nav>

      <div
        className={`offcanvas offcanvas-end offcanvas-beautified ${drawerOpen ? 'show' : ''}`}
        tabIndex="-1"
        id="sidebarMenu"
        aria-labelledby="sidebarMenuLabel"
        style={{ width: '275px', visibility: drawerOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header d-flex flex-column align-items-stretch p-4 border-0">
          <div className="d-flex align-items-center justify-content-between mb-3">
            <div className="d-flex align-items-center gap-2">
              <img src="/images/logo.png" alt="Supermarket" height="36" className="brand-logo-img" />
              <span className="brand-wordmark brand-wordmark--light">Supermarket</span>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              aria-label="Cerrar"
              onClick={() => setDrawerOpen(false)}
            />
          </div>

          {user ? (
            <div>
              <div className="d-flex align-items-center gap-2 mb-3">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center fw-bold"
                  style={{
                    width: '40px',
                    height: '40px',
                    backgroundColor: 'var(--bs-primary)',
                    color: 'var(--brand-ink)',
                  }}
                >
                  {user.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div>
                  <div className="small opacity-75">Bienvenido</div>
                  <h6 className="mb-0 fw-bold text-white" id="sidebarMenuLabel">
                    {user.name}
                  </h6>
                </div>
              </div>
              <div className="d-grid gap-2">
                {user.role === 'ROLE_ADMINISTRATOR' && (
                  <Link
                    to="/admin/inicio"
                    className="btn btn-primary rounded-3 btn-sm"
                    onClick={() => setDrawerOpen(false)}
                  >
                    <i className="bi bi-speedometer2 me-1" /> Panel Admin
                  </Link>
                )}
                <button
                  type="button"
                  className="btn btn-outline-light rounded-3 btn-sm"
                  onClick={handleLogout}
                >
                  <i className="bi bi-box-arrow-right me-1" /> Cerrar sesión
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h5 className="offcanvas-title mb-3 fw-bold text-white" id="sidebarMenuLabel">
                ¡Bienvenido a Supermarket!
              </h5>
              <div className="d-flex gap-2">
                <Link
                  to="/autenticacion/iniciar-sesion"
                  className="btn btn-primary rounded-3 flex-fill btn-sm"
                  onClick={() => setDrawerOpen(false)}
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/autenticacion/registrarse"
                  className="btn btn-outline-light rounded-3 flex-fill btn-sm"
                  onClick={() => setDrawerOpen(false)}
                >
                  Registrarse
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="offcanvas-body d-flex flex-column justify-content-between p-3 bg-white">
          <div>
            <div className="text-uppercase small fw-bold text-muted px-2 mb-2">Navegación</div>
            <ul className="list-unstyled d-grid gap-1">
              <li>
                <Link
                  to="/inicio"
                  className="nav-link offcanvas-cat-link d-flex align-items-center gap-2"
                  onClick={() => setDrawerOpen(false)}
                >
                  <span className="offcanvas-cat-icon">
                    <i className="bi bi-house-fill" />
                  </span>
                  <span className="fw-semibold">Inicio</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/carrito"
                  className="nav-link offcanvas-cat-link d-flex align-items-center gap-2"
                  onClick={() => setDrawerOpen(false)}
                >
                  <span className="offcanvas-cat-icon">
                    <i className="bi bi-cart-fill" />
                  </span>
                  <span className="fw-semibold">Mi carrito</span>
                </Link>
              </li>
            </ul>

            <div className="text-uppercase small fw-bold text-muted px-2 mt-3 mb-2">Categorías</div>
            <ul className="list-unstyled d-grid gap-1">
              <li>
                <Link
                  to="/busqueda?categoria=ofertas"
                  className="nav-link offcanvas-cat-link d-flex align-items-center gap-2"
                  onClick={() => setDrawerOpen(false)}
                >
                  <span className="offcanvas-cat-icon">
                    <i className="bi bi-tag-fill" />
                  </span>
                  <span className="fw-bold">Ofertas</span>
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/busqueda?categoria=${cat.id}`}
                    className="nav-link offcanvas-cat-link d-flex align-items-center gap-2"
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span className="offcanvas-cat-icon">
                      <i className={cat.icon} />
                    </span>
                    <span className="fw-medium">{cat.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {drawerOpen && (
        <div className="offcanvas-backdrop fade show" onClick={() => setDrawerOpen(false)} />
      )}
    </>
  );
}
