import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getCategoryProductsPageRequest } from '../../api/catalog';
import CardCarousel from './CardCarousel';
import ProductCard from '../common/ProductCard';

export default function CategoryHomeSection({ section }) {
  const { category, totalProducts, featuredItems = [] } = section;
  const [products, setProducts] = useState(section.products?.items || []);
  const [nextPage, setNextPage] = useState((section.products?.page ?? 0) + 1);
  const [hasNext, setHasNext] = useState(Boolean(section.products?.hasNext));
  const [loadingMore, setLoadingMore] = useState(false);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      const { data } = await getCategoryProductsPageRequest(category.id, nextPage, 6);
      setProducts((prev) => [...prev, ...(data.items || [])]);
      setNextPage((prev) => prev + 1);
      setHasNext(Boolean(data.hasNext));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section className="container my-5">
      <div className="category-section-block p-4 p-md-5">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4 pb-3 border-bottom">
          <div className="d-flex align-items-center gap-3">
            <span className="category-icon-badge">
              <i className={category.icon} />
            </span>
            <div>
              <span className="text-uppercase small fw-bold text-muted">
                {totalProducts} productos disponibles
              </span>
              <h3 className="fw-bolder fs-2 text-dark mb-0">{category.name}</h3>
            </div>
          </div>

          <Link
            to={`/busqueda?categoria=${category.id}`}
            className="btn btn-outline-dark rounded-pill px-3 py-2 fw-bold btn-sm"
          >
            Ver todo en {category.name} <i className="bi bi-arrow-right ms-1" />
          </Link>
        </div>

        {/* Fila 1: Carrusel de 3 cards (Más vendidos y ofertas de la categoría) */}
        {featuredItems.length > 0 && (
          <div className="category-featured-band p-3 p-md-4 mb-4">
            <CardCarousel
              items={featuredItems}
              itemsPerSlide={3}
              ariaLabel={`Destacados y ofertas en ${category.name}`}
              headerRight={
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="badge rounded-pill px-3 py-2"
                    style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}
                  >
                    <i className="bi bi-stars me-1" /> DESTACADOS
                  </span>
                  <span className="fw-bold text-dark">
                    Ofertas y más vendidos en {category.name}
                  </span>
                </div>
              }
              renderItem={(item) => <ProductCard product={item} />}
            />
          </div>
        )}

        {/* Fila 2: 2 sub-filas de 3 cards (6 productos iniciales) + botón Ver más */}
        <div>
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h5 className="fw-bold text-dark mb-0">Explora {category.name}</h5>
            <small className="text-muted fw-semibold">
              Mostrando {products.length} de {totalProducts}
            </small>
          </div>

          <div className="row g-4">
            {products.map((product) => (
              <div className="col-12 col-sm-6 col-lg-4" key={product.id}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          {hasNext && (
            <div className="text-center mt-4">
              <button
                type="button"
                className="btn btn-primary rounded-pill px-4 py-2 fw-bold"
                disabled={loadingMore}
                onClick={handleLoadMore}
              >
                {loadingMore ? 'Cargando...' : `Ver más de ${category.name}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
