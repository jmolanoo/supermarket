import { createContext, useContext, useEffect, useState } from 'react';
import { getCategoriesRequest } from '../api/catalog';

const CatalogContext = createContext(null);

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog debe usarse dentro de CatalogProvider');
  return ctx;
}

export function CatalogProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [rawQuery, setRawQuery] = useState('');

  useEffect(() => {
    let active = true;
    getCategoriesRequest()
      .then(({ data }) => {
        if (active) setCategories(data || []);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <CatalogContext.Provider value={{ categories, rawQuery, setRawQuery }}>
      {children}
    </CatalogContext.Provider>
  );
}
