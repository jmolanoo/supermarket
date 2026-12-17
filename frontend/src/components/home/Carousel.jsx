import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const SLIDES = [
  {
    src: '/images/carrusel-1.jpg?v=5',
    alt: 'Lleva más, paga menos - Productos reales y descuentos en Supermarket',
    to: '/busqueda?categoria=ofertas',
  },
  {
    src: '/images/carrusel-2.jpg?v=5',
    alt: 'Ofertas de la semana - Bebidas y snacks reales hasta 30% OFF',
    to: '/busqueda?categoria=ofertas',
  },
  {
    src: '/images/carrusel-3.jpg?v=5',
    alt: 'Todo para tu hogar - Despensa y aseo hasta 40% OFF en Supermarket',
    to: '/busqueda?categoria=ofertas',
  },
];

const INTERVAL_MS = 7500;

export default function Carousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused, activeIndex]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % SLIDES.length);
  };

  return (
    <div className="container mt-4">
      <div
        id="mainCarousel"
        className="carousel slide mb-4 carousel-modern-frame"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="carousel-inner">
          {SLIDES.map((slide, idx) => (
            <div key={slide.src} className={`carousel-item ${idx === activeIndex ? 'active' : ''}`}>
              <div className="carousel-banner-frame">
                <Link to={slide.to} className="d-block w-100 h-100">
                  <img
                    src={slide.src}
                    className="d-block w-100 h-100 carousel-slide-img"
                    alt={slide.alt}
                  />
                </Link>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="carousel-nav-btn prev"
          aria-label="Slide anterior"
          onClick={handlePrev}
        >
          <i className="bi bi-chevron-left fs-5" />
        </button>

        <button
          type="button"
          className="carousel-nav-btn next"
          aria-label="Siguiente slide"
          onClick={handleNext}
        >
          <i className="bi bi-chevron-right fs-5" />
        </button>

        <div className="carousel-dots">
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.src}
              type="button"
              className={`carousel-dot ${idx === activeIndex ? 'active' : ''}`}
              aria-label={`Ir al slide ${idx + 1}`}
              onClick={() => setActiveIndex(idx)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
