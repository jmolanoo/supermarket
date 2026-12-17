import { Link } from 'react-router-dom';
import { onImageError } from '../../utils/formatCurrency';

const CATEGORY_META = {
  bebidas: {
    image: '/images/categories/bebidas.jpg?v=7',
    subtitle: 'Gaseosas, jugos, aguas y bebidas frías para toda ocasión.',
  },
  despensa: {
    image: '/images/categories/despensa.jpg?v=6',
    subtitle: 'Granos, aceites, pastas y básicos esenciales de cocina.',
  },
  limpieza: {
    image: '/images/categories/limpieza.jpg?v=7',
    subtitle: 'Detergentes, desinfectantes y cuidado integral del hogar.',
  },
  snacks: {
    image: '/images/categories/snacks.jpg?v=7',
    subtitle: 'Pasabocas, galletas, dulces y antojos para compartir.',
  },
  farmacia: {
    image: '/images/categories/farmacia.jpg?v=7',
    subtitle: 'Bienestar diario, cuidado personal y botiquín en casa.',
  },
  papeleria: {
    image: '/images/categories/papeleria.jpg?v=7',
    subtitle: 'Cuadernos, útiles escolares y suministros de oficina.',
  },
  carnes: {
    image: '/images/categories/carnes.jpg?v=5',
    subtitle: 'Cortes frescos de res, pollo, cerdo, pescado y charcutería.',
  },
};

function getCategoryMeta(name = '') {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  return CATEGORY_META[normalized] || {
    image: '/images/carrusel-1.jpg',
    subtitle: 'Explora todos los productos disponibles en esta categoría.',
  };
}

export default function CategoryShowcase({ categories }) {
  if (!categories || categories.length === 0) return null;

  return (
    <section className="container my-5">
      <div className="d-flex justify-content-between align-items-end mb-4">
        <div>
          <span
            className="badge rounded-pill mb-2 px-3 py-2"
            style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}
          >
            EXPLORA POR PASILLO
          </span>
          <h3 className="fw-bolder fs-2 mb-0">Categorías</h3>
        </div>
      </div>

      <div className="row g-4">
        {categories.map((category) => {
          const meta = getCategoryMeta(category.name);
          return (
            <div className="col-12 col-md-6" key={category.id}>
              <Link
                to={`/busqueda?categoria=${category.id}`}
                className="category-feature-card"
              >
                <img
                  src={meta.image}
                  loading="lazy"
                  decoding="async"
                  onError={onImageError}
                  alt={category.name}
                  className="category-fullbleed-bg"
                />
                <div className="category-fullbleed-overlay" />
                <div className="category-fullbleed-content">
                  <div className="d-flex align-items-center justify-content-between">
                    <span className="category-icon-badge">
                      <i className={category.icon} />
                    </span>
                    <span className="category-explore-pill">
                      Explorar <i className="bi bi-arrow-right category-arrow" />
                    </span>
                  </div>

                  <div>
                    <h4 className="fw-bolder fs-3 text-white mb-1">{category.name}</h4>
                    <p className="small mb-0" style={{ color: 'rgba(255, 255, 255, 0.88)' }}>
                      {meta.subtitle}
                    </p>
                  </div>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
