import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getHomeSectionsRequest } from '../../api/catalog';
import { useCatalog } from '../../context/CatalogContext';
import Carousel from '../../components/home/Carousel';
import CategoryShowcase from '../../components/home/CategoryShowcase';
import CardCarousel from '../../components/home/CardCarousel';
import CategoryHomeSection from '../../components/home/CategoryHomeSection';
import ProductOfferCard from '../../components/common/ProductOfferCard';

export default function HomePage() {
  const { categories, setRawQuery } = useCatalog();
  const [searchParams] = useSearchParams();
  const loggedOut = searchParams.get('logout') !== null;

  const [offers, setOffers] = useState([]);
  const [totalOffers, setTotalOffers] = useState(0);
  const [categorySections, setCategorySections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Supermarket';
    setRawQuery('');

    let active = true;
    setLoading(true);
    getHomeSectionsRequest()
      .then(({ data }) => {
        if (!active) return;
        setOffers(data.offers || []);
        setTotalOffers(data.totalOffers || 0);
        setCategorySections(data.categorySections || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [setRawQuery]);

  return (
    <>
      {loggedOut && (
        <div className="container mt-3">
          <div className="alert alert-success rounded-4">Sesión cerrada correctamente.</div>
        </div>
      )}

      <Carousel />
      <CategoryShowcase categories={categories} />

      {offers.length > 0 && (
        <section className="container my-5">
          <div className="bg-secondary rounded-5 p-4 p-md-5">
            <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
              <div>
                <span
                  className="badge rounded-pill mb-2 px-3 py-2"
                  style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}
                >
                  DESCUENTOS DESTACADOS
                </span>
                <h3 className="fw-bolder fs-2 text-dark mb-0">¡Productos en Oferta!</h3>
              </div>

              <Link
                to="/busqueda?categoria=ofertas"
                className="btn btn-primary rounded-pill px-4 py-2 fw-bold"
              >
                Ver todas las ofertas ({totalOffers}) <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>

            <CardCarousel
              items={offers}
              itemsPerSlide={3}
              ariaLabel="Carrusel de productos en oferta"
              renderItem={(variant) => <ProductOfferCard variant={variant} />}
            />
          </div>
        </section>
      )}

      {loading && categorySections.length === 0 ? (
        <div className="container my-5 text-center py-5">
          <div className="spinner-border text-primary" role="status" />
        </div>
      ) : (
        categorySections.map((section) => (
          <CategoryHomeSection key={section.category.id} section={section} />
        ))
      )}
    </>
  );
}
