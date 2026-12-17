import { useMemo, useState } from 'react';

export default function CardCarousel({
  items = [],
  renderItem,
  itemsPerSlide = 3,
  ariaLabel = 'Carrusel de productos',
  headerRight = null,
}) {
  const [slideIndex, setSlideIndex] = useState(0);

  const slides = useMemo(() => {
    const chunked = [];
    for (let i = 0; i < items.length; i += itemsPerSlide) {
      chunked.push(items.slice(i, i + itemsPerSlide));
    }
    return chunked;
  }, [items, itemsPerSlide]);

  if (slides.length === 0) return null;

  const safeIndex = Math.min(slideIndex, slides.length - 1);
  const currentItems = slides[safeIndex];
  const canNavigate = slides.length > 1;

  const handlePrev = () => {
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setSlideIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <div className="cards-carousel-shell" role="region" aria-label={ariaLabel}>
      {(canNavigate || headerRight) && (
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>{headerRight}</div>
          {canNavigate && (
            <div className="d-flex align-items-center gap-2 ms-auto">
              <span className="small fw-semibold text-muted me-1">
                {safeIndex + 1} / {slides.length}
              </span>
              <button
                type="button"
                className="cards-carousel-btn"
                aria-label="Slide anterior"
                onClick={handlePrev}
              >
                <i className="bi bi-chevron-left" />
              </button>
              <button
                type="button"
                className="cards-carousel-btn"
                aria-label="Siguiente slide"
                onClick={handleNext}
              >
                <i className="bi bi-chevron-right" />
              </button>
            </div>
          )}
        </div>
      )}

      <div className="row g-4">
        {currentItems.map((item, idx) => (
          <div
            className="col-12 col-sm-6 col-lg-4"
            key={item.variantId || item.id || idx}
          >
            {renderItem(item)}
          </div>
        ))}
      </div>

      {canNavigate && (
        <div className="d-flex justify-content-center align-items-center gap-2 mt-4">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`cards-carousel-dot ${idx === safeIndex ? 'active' : ''}`}
              aria-label={`Ir al grupo ${idx + 1}`}
              onClick={() => setSlideIndex(idx)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
