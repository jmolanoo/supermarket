import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminInventoryRequest, updateVariantOfferRequest } from '../../api/admin';
import Modal from '../../components/common/Modal';
import { formatCurrency, onImageError } from '../../utils/formatCurrency';

const PAGE_SIZE = 20;
const PRESET_DISCOUNTS = [10, 15, 20, 25, 30];

export default function AdminOffersPage() {
  const [inventory, setInventory] = useState({ todos: [], categories: [] });
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(0);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [offerMode, setOfferMode] = useState('percent');
  const [discountPercent, setDiscountPercent] = useState(15);
  const [customPrice, setCustomPrice] = useState('');

  const [editTarget, setEditTarget] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const { data } = await getAdminInventoryRequest();
      setInventory(data);
    } catch {
      setErrorMessage('No se pudieron cargar las ofertas.');
    }
  }, []);

  useEffect(() => {
    document.title = 'Ofertas | Supermarket Admin';
    loadData();
  }, [loadData]);

  const activeOffers = useMemo(
    () => (inventory.todos || []).filter((v) => v.offerPrice !== null && v.offerPrice !== undefined),
    [inventory.todos]
  );

  const nonOfferVariants = useMemo(
    () => (inventory.todos || []).filter((v) => v.offerPrice === null || v.offerPrice === undefined),
    [inventory.todos]
  );

  const filteredOffers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activeOffers.filter((v) => {
      const matchesQ =
        !q ||
        v.productName.toLowerCase().includes(q) ||
        v.categoryName.toLowerCase().includes(q) ||
        (v.supplierName || '').toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'all' || String(v.categoryId) === String(categoryFilter);
      return matchesQ && matchesCat;
    });
  }, [activeOffers, searchTerm, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOffers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = filteredOffers.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const avgDiscount = useMemo(() => {
    if (activeOffers.length === 0) return 0;
    const sum = activeOffers.reduce((acc, v) => acc + (v.discountPercent || 0), 0);
    return Math.round(sum / activeOffers.length);
  }, [activeOffers]);

  const activeTargetVariant = useMemo(() => {
    if (editTarget) return editTarget;
    return nonOfferVariants.find((v) => String(v.id) === String(selectedVariantId)) || null;
  }, [editTarget, nonOfferVariants, selectedVariantId]);

  const previewPrice = useMemo(() => {
    if (!activeTargetVariant) return null;
    const base = Number(activeTargetVariant.price);
    if (offerMode === 'percent') {
      const raw = (base * (100 - Number(discountPercent || 0))) / 100;
      return base >= 1000 ? Math.max(100, Math.round(raw / 100) * 100) : Math.round(raw);
    }
    return Number(customPrice || 0);
  }, [activeTargetVariant, offerMode, discountPercent, customPrice]);

  const openEditOffer = (variant) => {
    setEditTarget(variant);
    setOfferMode('price');
    setCustomPrice(String(variant.offerPrice));
    setDiscountPercent(variant.discountPercent || 15);
  };

  const openCreateOffer = () => {
    setEditTarget(null);
    setSelectedVariantId(nonOfferVariants[0] ? String(nonOfferVariants[0].id) : '');
    setOfferMode('percent');
    setDiscountPercent(15);
    setCustomPrice('');
    setCreateOpen(true);
  };

  const handleSaveOffer = async (e) => {
    e.preventDefault();
    if (!activeTargetVariant) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const payload =
        offerMode === 'percent'
          ? { discountPercent: Number(discountPercent) }
          : { offerPrice: Number(customPrice) };
      const { data } = await updateVariantOfferRequest(activeTargetVariant.id, payload);
      setSuccessMessage(data.message);
      setCreateOpen(false);
      setEditTarget(null);
      await loadData();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo guardar la oferta.');
    }
  };

  const handleRemoveOffer = async (variant) => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await updateVariantOfferRequest(variant.id, {});
      setSuccessMessage(`${data.message} (${variant.productName} · ${variant.size})`);
      await loadData();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo quitar la oferta.');
    }
  };

  const modalOpen = createOpen || Boolean(editTarget);

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="fw-bolder mb-1">Gestión de Ofertas</h2>
          <p className="text-muted small mb-0">
            Administra descuentos por porcentaje o precio fijo para todo el catálogo.
          </p>
        </div>

        <button type="button" className="btn btn-primary rounded-pill px-4" onClick={openCreateOffer}>
          <i className="bi bi-plus-lg me-1" /> Crear oferta
        </button>
      </div>

      {successMessage && <div className="alert alert-success rounded-4">{successMessage}</div>}
      {errorMessage && <div className="alert alert-danger rounded-4">{errorMessage}</div>}

      <div className="admin-kpi-strip mb-4">
        <div className="admin-kpi-grid admin-kpi-grid--3">
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-tags-fill" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Variantes en oferta</div>
              <div className="admin-kpi-value">{activeOffers.length}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-percent" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Descuento promedio</div>
              <div className="admin-kpi-value">{avgDiscount}%</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-box-seam" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Elegibles para oferta</div>
              <div className="admin-kpi-value">{nonOfferVariants.length}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-panel-card mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-7">
            <div className="input-group">
              <span className="input-group-text rounded-start-pill"><i className="bi bi-search" /></span>
              <input
                type="text"
                className="form-control rounded-end-pill"
                placeholder="Buscar oferta por producto, categoría o proveedor..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          </div>
          <div className="col-md-5">
            <select
              className="form-select rounded-pill"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="all">Todas las categorías</option>
              {(inventory.categories || []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="admin-panel-card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Tamaño</th>
                <th>Precio base</th>
                <th>Precio oferta</th>
                <th>Descuento</th>
                <th>Vendidos</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={v.image}
                        onError={onImageError}
                        alt={v.productName}
                        className="rounded border bg-white p-1"
                        style={{ width: '42px', height: '42px', objectFit: 'contain' }}
                      />
                      <div>
                        <div className="fw-bold">{v.productName}</div>
                        <small className="text-muted">{v.supplierName}</small>
                      </div>
                    </div>
                  </td>
                  <td>{v.categoryName}</td>
                  <td>{v.size}</td>
                  <td className="text-muted text-decoration-line-through">{formatCurrency(v.price)}</td>
                  <td className="fw-bold text-success">{formatCurrency(v.offerPrice)}</td>
                  <td>
                    <span className="badge rounded-pill" style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}>
                      -{v.discountPercent || 0}%
                    </span>
                  </td>
                  <td>
                    <span className="badge rounded-pill bg-secondary text-dark">{v.unitsSold || 0} uds</span>
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm rounded-pill px-3"
                        onClick={() => openEditOffer(v)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm rounded-pill px-3"
                        onClick={() => handleRemoveOffer(v)}
                      >
                        Quitar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
            <small className="text-muted">
              Mostrando {pageItems.length} de {filteredOffers.length} ofertas (página {safePage + 1} de {totalPages})
            </small>
            <div className="btn-group btn-group-sm">
              <button
                type="button"
                className="btn btn-outline-dark"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Anterior
              </button>
              <button
                type="button"
                className="btn btn-outline-dark"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => {
          setCreateOpen(false);
          setEditTarget(null);
        }}
        title={editTarget ? `Editar oferta · ${editTarget.productName}` : 'Aplicar nueva oferta'}
      >
        <form onSubmit={handleSaveOffer}>
          {!editTarget && (
            <div className="mb-3">
              <label className="form-label fw-semibold">Producto / Variante sin oferta</label>
              <select
                className="form-select rounded-4"
                value={selectedVariantId}
                onChange={(e) => setSelectedVariantId(e.target.value)}
                required
              >
                {nonOfferVariants.slice(0, 150).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.productName} ({v.size}) — {formatCurrency(v.price)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeTargetVariant && (
            <div className="p-3 rounded-4 bg-secondary mb-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-bold">{activeTargetVariant.productName}</div>
                <small className="text-muted">
                  {activeTargetVariant.size} · Precio base: <strong>{formatCurrency(activeTargetVariant.price)}</strong>
                </small>
              </div>
              {previewPrice > 0 && previewPrice < Number(activeTargetVariant.price) && (
                <div className="text-end">
                  <small className="text-muted d-block">Nuevo precio</small>
                  <strong className="text-success fs-5">{formatCurrency(previewPrice)}</strong>
                </div>
              )}
            </div>
          )}

          <div className="btn-group w-100 mb-3">
            <button
              type="button"
              className={`btn ${offerMode === 'percent' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setOfferMode('percent')}
            >
              Por porcentaje (%)
            </button>
            <button
              type="button"
              className={`btn ${offerMode === 'price' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setOfferMode('price')}
            >
              Precio fijo ($)
            </button>
          </div>

          {offerMode === 'percent' ? (
            <div className="mb-3">
              <div className="d-flex flex-wrap gap-2 mb-2">
                {PRESET_DISCOUNTS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    className={`btn btn-sm rounded-pill ${
                      Number(discountPercent) === pct ? 'btn-primary' : 'btn-outline-dark'
                    }`}
                    onClick={() => setDiscountPercent(pct)}
                  >
                    -{pct}%
                  </button>
                ))}
              </div>
              <label className="form-label fw-semibold">Porcentaje de descuento (1 - 90%)</label>
              <input
                type="number"
                min="1"
                max="90"
                className="form-control rounded-4"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                required
              />
            </div>
          ) : (
            <div className="mb-3">
              <label className="form-label fw-semibold">Precio de oferta ($ COP)</label>
              <input
                type="number"
                step="1"
                min="1"
                className="form-control rounded-4"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                required
              />
            </div>
          )}

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button
              type="button"
              className="btn btn-light"
              onClick={() => {
                setCreateOpen(false);
                setEditTarget(null);
              }}
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary fw-semibold px-4">
              Guardar oferta
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
