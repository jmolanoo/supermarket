import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const PRICE_OPTIONS = [
  { id: 'precioMin_0', value: '0', label: '$0 - $5.000' },
  { id: 'precioMin_5000', value: '5000', label: '$5.000 - $10.000' },
  { id: 'precioMin_10000', value: '10000', label: '$10.000 - $15.000' },
  { id: 'precioMin_15000', value: '15000', label: '$15.000 - $20.000' },
  { id: 'precioMin_20000', value: '20000', label: '$20.000 - $25.000' },
  { id: 'precioMin_25000', value: '25000', label: 'Más de $25.000' },
];

export default function ResultsFilter({ categories, categoriaSeleccionada, precioMin, rawQuery }) {
  const [selectedCategory, setSelectedCategory] = useState(
    categoriaSeleccionada ? String(categoriaSeleccionada) : ''
  );
  const [selectedPrice, setSelectedPrice] = useState(
    precioMin !== null && precioMin !== undefined ? String(precioMin) : ''
  );
  const [openSection, setOpenSection] = useState(
    categoriaSeleccionada ? 'cat' : null
  );
  const navigate = useNavigate();

  const toggleSection = (key) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (rawQuery) params.set('q', rawQuery);
    if (selectedCategory) params.set('categoria', selectedCategory);
    if (selectedPrice !== '') params.set('precioMin', selectedPrice);
    const qs = params.toString();
    navigate(qs ? `/busqueda?${qs}` : '/busqueda');
  };

  return (
    <div className="bg-secondary rounded-5 p-4">
      <h3 className="fw-bolder fs-3 text-dark my-4">Filtrar resultados</h3>

      <form onSubmit={handleSubmit}>
        <div className="accordion" id="filterAccordion">
          <div className="accordion-item">
            <h2 className="accordion-header" id="headingCategory">
              <button
                className={`accordion-button bg-secondary ${openSection === 'cat' ? '' : 'collapsed'}`}
                type="button"
                aria-expanded={openSection === 'cat'}
                onClick={() => toggleSection('cat')}
              >
                Categoría
              </button>
            </h2>
            <div className={`accordion-collapse collapse ${openSection === 'cat' ? 'show' : ''}`}>
              <div className="accordion-body bg-secondary">
                <div className="form-check mb-1 pb-1 border-bottom border-dark-subtle">
                  <input
                    className="form-check-input border border-dark"
                    type="radio"
                    name="categoria"
                    id="categoria_ofertas"
                    value="ofertas"
                    checked={selectedCategory === 'ofertas'}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                  />
                  <label className="form-check-label fw-bold" htmlFor="categoria_ofertas">
                    <i className="bi bi-tag-fill me-1 text-success" />
                    Ofertas
                  </label>
                </div>
                {categories.map((cat) => (
                  <div className="form-check" key={cat.id}>
                    <input
                      className="form-check-input border border-dark"
                      type="radio"
                      name="categoria"
                      id={`categoria_${cat.id}`}
                      value={cat.id}
                      checked={selectedCategory === String(cat.id)}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                    />
                    <label className="form-check-label" htmlFor={`categoria_${cat.id}`}>
                      {cat.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="accordion-item">
            <h2 className="accordion-header" id="headingPrice">
              <button
                className={`accordion-button bg-secondary ${openSection === 'price' ? '' : 'collapsed'}`}
                type="button"
                aria-expanded={openSection === 'price'}
                onClick={() => toggleSection('price')}
              >
                Precio
              </button>
            </h2>
            <div className={`accordion-collapse collapse ${openSection === 'price' ? 'show' : ''}`}>
              <div className="accordion-body bg-secondary">
                {PRICE_OPTIONS.map((opt) => (
                  <div className="form-check" key={opt.id}>
                    <input
                      className="form-check-input border border-dark"
                      type="radio"
                      name="precioMin"
                      id={opt.id}
                      value={opt.value}
                      checked={selectedPrice === opt.value}
                      onChange={(e) => setSelectedPrice(e.target.value)}
                    />
                    <label className="form-check-label" htmlFor={opt.id}>
                      {opt.label}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-100 mt-4 rounded-3">
          Aplicar filtros
        </button>
        <Link
          to="/busqueda"
          className="btn btn-light w-100 mt-2 rounded-3"
          onClick={() => {
            setSelectedCategory('');
            setSelectedPrice('');
          }}
        >
          Limpiar filtros
        </Link>
      </form>
    </div>
  );
}
