import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { searchCatalogRequest } from '../../api/catalog';
import { useCatalog } from '../../context/CatalogContext';
import ResultsFilter from '../../components/search/ResultsFilter';
import ProductCard from '../../components/common/ProductCard';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const categoria = searchParams.get('categoria') || '';
  const precioMin = searchParams.get('precioMin') || '';

  const { categories, setRawQuery } = useCatalog();
  const [results, setResults] = useState([]);
  const [heading, setHeading] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Resultados de búsqueda | Supermarket';
    setRawQuery(q);

    let active = true;
    setLoading(true);
    searchCatalogRequest({ q, categoria, precioMin })
      .then(({ data }) => {
        if (!active) return;
        setResults(data.items || []);
        setHeading(data.heading || '');
      })
      .catch(() => {
        if (active) setResults([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, categoria, precioMin, setRawQuery]);

  return (
    <main className="container my-5">
      <div className="row g-4">
        <aside className="col-12 col-lg-3">
          <ResultsFilter
            key={`${q}-${categoria}-${precioMin}`}
            categories={categories}
            categoriaSeleccionada={categoria}
            precioMin={precioMin}
            rawQuery={q}
          />
        </aside>
        <section className="col-12 col-lg-9">
          {heading && <h4 className="fw-bold mb-3">Resultados para: {heading}</h4>}

          {loading ? (
            <div className="text-center my-5">
              <div className="spinner-border text-primary" role="status" />
            </div>
          ) : results.length === 0 ? (
            <div className="text-center my-5">
              <p className="fs-5 text-muted">No se encontraron productos.</p>
            </div>
          ) : (
            <div className="row g-4">
              {results.map((product) => (
                <div className="col-12 col-sm-6 col-xl-4" key={product.id}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
