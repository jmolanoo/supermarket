import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  adjustStockRequest,
  createProductRequest,
  createVariantRequest,
  deleteVariantRequest,
  getAdminInventoryRequest,
  updateVariantOfferRequest,
  updateVariantRequest,
} from '../../api/admin';
import InventoryTable from '../../components/admin/InventoryTable';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/formatCurrency';

const PAGE_SIZE = 20;

export default function AdminInventoryPage() {
  const [inventory, setInventory] = useState({
    todos: [],
    porAgotarse: [],
    agotados: [],
    categories: [],
    products: [],
    suppliers: [],
  });
  const [activeTab, setActiveTab] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeSupplier, setActiveSupplier] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [page, setPage] = useState(0);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [createProductOpen, setCreateProductOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    categoryId: '',
    supplierId: '',
    image: '',
    price: '',
    size: '',
    stock: '',
  });

  const [createVariantOpen, setCreateVariantOpen] = useState(false);
  const [newVariant, setNewVariant] = useState({
    productId: '',
    size: '',
    price: '',
    offerPrice: '',
    stock: '',
  });

  const [stockTarget, setStockTarget] = useState(null);
  const [stockAmount, setStockAmount] = useState(1);

  const [offerTarget, setOfferTarget] = useState(null);
  const [offerMode, setOfferMode] = useState('percent');
  const [offerPercent, setOfferPercent] = useState(15);
  const [offerFixedPrice, setOfferFixedPrice] = useState('');

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    categoryId: '',
    supplierId: '',
    image: '',
    size: '',
    price: '',
    offerPrice: '',
    stock: '',
  });

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadInventory = useCallback(async () => {
    try {
      const { data } = await getAdminInventoryRequest();
      setInventory(data);
    } catch {
      setErrorMessage('No se pudo cargar el inventario.');
    }
  }, []);

  useEffect(() => {
    document.title = 'Inventario | Supermarket Admin';
    loadInventory();
  }, [loadInventory]);

  const inOfferVariants = useMemo(
    () => (inventory.todos || []).filter((v) => v.offerPrice !== null && v.offerPrice !== undefined),
    [inventory.todos]
  );

  const bestSellingVariants = useMemo(
    () =>
      [...(inventory.todos || [])]
        .filter((v) => (v.unitsSold || 0) > 0)
        .sort((a, b) => (b.unitsSold || 0) - (a.unitsSold || 0)),
    [inventory.todos]
  );

  const tabBaseList = useMemo(() => {
    switch (activeTab) {
      case 'ofertas':
        return inOfferVariants;
      case 'mas-vendidos':
        return bestSellingVariants;
      case 'por-agotarse':
        return inventory.porAgotarse || [];
      case 'agotados':
        return inventory.agotados || [];
      default:
        return inventory.todos || [];
    }
  }, [activeTab, inventory, inOfferVariants, bestSellingVariants]);

  const filteredList = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const filtered = tabBaseList.filter((v) => {
      const matchesSearch =
        !q ||
        v.productName.toLowerCase().includes(q) ||
        v.categoryName.toLowerCase().includes(q) ||
        (v.supplierName || '').toLowerCase().includes(q);
      const matchesCat = activeCategory === 'all' || String(v.categoryId) === String(activeCategory);
      const matchesSup = activeSupplier === 'all' || String(v.supplierId || '') === String(activeSupplier);
      return matchesSearch && matchesCat && matchesSup;
    });

    if (activeTab === 'mas-vendidos' && sortBy === 'name') {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      if (sortBy === 'sold') return (b.unitsSold || 0) - (a.unitsSold || 0);
      if (sortBy === 'stock-asc') return (a.stock ?? 0) - (b.stock ?? 0);
      if (sortBy === 'price-desc') return Number(b.price) - Number(a.price);
      if (sortBy === 'discount') return (b.discountPercent || 0) - (a.discountPercent || 0);
      return a.productName.localeCompare(b.productName);
    });
  }, [tabBaseList, searchTerm, activeCategory, activeSupplier, sortBy, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageVariants = filteredList.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const openEditModal = (variant) => {
    setEditTarget(variant);
    setEditForm({
      name: variant.productName || '',
      categoryId: String(variant.categoryId || ''),
      supplierId: variant.supplierId ? String(variant.supplierId) : '',
      image: variant.image || '',
      size: variant.size || '',
      price: String(variant.price ?? ''),
      offerPrice:
        variant.offerPrice !== null && variant.offerPrice !== undefined ? String(variant.offerPrice) : '',
      stock: String(variant.stock ?? 0),
    });
  };

  const openOfferModal = (variant) => {
    setOfferTarget(variant);
    setOfferMode(variant.offerPrice ? 'price' : 'percent');
    setOfferPercent(variant.discountPercent || 15);
    setOfferFixedPrice(variant.offerPrice ? String(variant.offerPrice) : '');
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await createProductRequest({
        name: newProduct.name,
        categoryId: Number(newProduct.categoryId),
        supplierId: newProduct.supplierId ? Number(newProduct.supplierId) : null,
        image: newProduct.image,
        price: Number(newProduct.price),
        size: newProduct.size,
        stock: Number(newProduct.stock),
      });
      setSuccessMessage(data.message);
      setCreateProductOpen(false);
      setNewProduct({ name: '', categoryId: '', supplierId: '', image: '', price: '', size: '', stock: '' });
      await loadInventory();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'Error al crear producto.');
    }
  };

  const handleCreateVariant = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await createVariantRequest({
        productId: Number(newVariant.productId),
        size: newVariant.size,
        price: Number(newVariant.price),
        offerPrice: newVariant.offerPrice ? Number(newVariant.offerPrice) : null,
        stock: Number(newVariant.stock),
      });
      setSuccessMessage(data.message);
      setCreateVariantOpen(false);
      setNewVariant({ productId: '', size: '', price: '', offerPrice: '', stock: '' });
      await loadInventory();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'Error al crear variante.');
    }
  };

  const handleAdjustStock = async (action) => {
    if (!stockTarget) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await adjustStockRequest(stockTarget.id, action, Number(stockAmount));
      setSuccessMessage(data.message);
      setStockTarget(null);
      await loadInventory();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'Error al ajustar stock.');
    }
  };

  const handleSaveOffer = async (e) => {
    e.preventDefault();
    if (!offerTarget) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const payload =
        offerMode === 'percent'
          ? { discountPercent: Number(offerPercent) }
          : { offerPrice: Number(offerFixedPrice) };
      const { data } = await updateVariantOfferRequest(offerTarget.id, payload);
      setSuccessMessage(data.message);
      setOfferTarget(null);
      await loadInventory();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'Error al actualizar oferta.');
    }
  };

  const handleClearOffer = async () => {
    if (!offerTarget) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await updateVariantOfferRequest(offerTarget.id, {});
      setSuccessMessage(data.message);
      setOfferTarget(null);
      await loadInventory();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo quitar la oferta.');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await updateVariantRequest(editTarget.id, {
        name: editForm.name,
        categoryId: Number(editForm.categoryId),
        supplierId: editForm.supplierId ? Number(editForm.supplierId) : null,
        image: editForm.image,
        size: editForm.size,
        price: Number(editForm.price),
        offerPrice: editForm.offerPrice ? Number(editForm.offerPrice) : null,
        stock: Number(editForm.stock),
      });
      setSuccessMessage(data.message);
      setEditTarget(null);
      await loadInventory();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'Error al actualizar variante.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await deleteVariantRequest(deleteTarget.id);
      setSuccessMessage(data.message);
      setDeleteTarget(null);
      await loadInventory();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'Error al eliminar variante.');
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="fw-bolder mb-1">Inventario de Productos</h2>
          <p className="text-muted small mb-0">
            Control completo por producto, variante, proveedor, nivel de ventas y ofertas.
          </p>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-primary rounded-pill px-3"
            onClick={() => setCreateProductOpen(true)}
          >
            <i className="bi bi-plus-lg me-1" /> Producto
          </button>
          <button
            type="button"
            className="btn btn-outline-dark rounded-pill px-3 fw-semibold"
            onClick={() => setCreateVariantOpen(true)}
          >
            <i className="bi bi-layers me-1" /> Variante
          </button>
        </div>
      </div>

      {successMessage && <div className="alert alert-success rounded-4">{successMessage}</div>}
      {errorMessage && <div className="alert alert-danger rounded-4">{errorMessage}</div>}

      <div className="admin-kpi-strip mb-4">
        <div className="admin-kpi-grid admin-kpi-grid--4">
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-boxes" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Variantes activas</div>
              <div className="admin-kpi-value">{inventory.todos.length}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-tag-fill" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">En oferta</div>
              <div className="admin-kpi-value">{inOfferVariants.length}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-exclamation-triangle" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Stock bajo (&lt;10)</div>
              <div className="admin-kpi-value">{inventory.porAgotarse.length}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-x-octagon" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Agotados</div>
              <div className="admin-kpi-value">{inventory.agotados.length}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {[
          { key: 'todos', label: 'Todos', count: inventory.todos.length },
          { key: 'ofertas', label: 'En oferta', count: inOfferVariants.length },
          { key: 'mas-vendidos', label: 'Más vendidos', count: bestSellingVariants.length },
          { key: 'por-agotarse', label: 'Por agotarse (<10)', count: inventory.porAgotarse.length },
          { key: 'agotados', label: 'Agotados', count: inventory.agotados.length },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`btn btn-sm admin-pill-tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(tab.key);
              setPage(0);
            }}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      <div className="admin-panel-card mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-lg-4">
            <div className="input-group">
              <span className="input-group-text rounded-start-pill"><i className="bi bi-search" /></span>
              <input
                type="text"
                className="form-control rounded-end-pill"
                placeholder="Buscar producto, categoría o proveedor..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          </div>
          <div className="col-md-4 col-lg-3">
            <select
              className="form-select rounded-pill"
              value={activeCategory}
              onChange={(e) => {
                setActiveCategory(e.target.value);
                setPage(0);
              }}
            >
              <option value="all">Todas las categorías</option>
              {inventory.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div className="col-md-4 col-lg-3">
            <select
              className="form-select rounded-pill"
              value={activeSupplier}
              onChange={(e) => {
                setActiveSupplier(e.target.value);
                setPage(0);
              }}
            >
              <option value="all">Todos los proveedores</option>
              {(inventory.suppliers || []).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="col-md-4 col-lg-2">
            <select
              className="form-select rounded-pill"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="name">Nombre A-Z</option>
              <option value="sold">Más vendidos</option>
              <option value="stock-asc">Menor stock</option>
              <option value="price-desc">Mayor precio</option>
              <option value="discount">Mayor descuento</option>
            </select>
          </div>
        </div>
      </div>

      <div className="admin-panel-card">
        <InventoryTable
          variants={pageVariants}
          onOpenStock={(v) => {
            setStockTarget(v);
            setStockAmount(1);
          }}
          onOpenOffer={openOfferModal}
          onOpenEdit={openEditModal}
          onOpenDelete={setDeleteTarget}
        />

        {totalPages > 1 && (
          <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
            <small className="text-muted">
              Mostrando {pageVariants.length} de {filteredList.length} variantes (página {safePage + 1} de {totalPages})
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

      {/* Create Product Modal */}
      <Modal
        open={createProductOpen}
        onClose={() => setCreateProductOpen(false)}
        title="Crear nuevo producto"
        sizeClass="modal-lg"
      >
        <form onSubmit={handleCreateProduct}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold">Nombre del producto</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Categoría</label>
              <select
                className="form-select rounded-4"
                value={newProduct.categoryId}
                onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                required
              >
                <option value="">Seleccionar categoría</option>
                {inventory.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Proveedor asignado</label>
              <select
                className="form-select rounded-4"
                value={newProduct.supplierId}
                onChange={(e) => setNewProduct({ ...newProduct, supplierId: e.target.value })}
              >
                <option value="">Sin proveedor</option>
                {(inventory.suppliers || []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Imagen (URL o ruta)</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={newProduct.image}
                onChange={(e) => setNewProduct({ ...newProduct, image: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Precio</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="form-control rounded-4"
                value={newProduct.price}
                onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Tamaño</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={newProduct.size}
                onChange={(e) => setNewProduct({ ...newProduct, size: e.target.value })}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Stock inicial</label>
              <input
                type="number"
                min="0"
                className="form-control rounded-4"
                value={newProduct.stock}
                onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" className="btn btn-light" onClick={() => setCreateProductOpen(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary fw-semibold px-4">Guardar</button>
          </div>
        </form>
      </Modal>

      {/* Create Variant Modal */}
      <Modal
        open={createVariantOpen}
        onClose={() => setCreateVariantOpen(false)}
        title="Crear nueva variante"
      >
        <form onSubmit={handleCreateVariant}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label fw-semibold">Producto base</label>
              <select
                className="form-select rounded-4"
                value={newVariant.productId}
                onChange={(e) => setNewVariant({ ...newVariant, productId: e.target.value })}
                required
              >
                <option value="">Seleccionar producto</option>
                {inventory.products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Tamaño</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={newVariant.size}
                onChange={(e) => setNewVariant({ ...newVariant, size: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Precio</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="form-control rounded-4"
                value={newVariant.price}
                onChange={(e) => setNewVariant({ ...newVariant, price: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Precio oferta (opcional)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="form-control rounded-4"
                value={newVariant.offerPrice}
                onChange={(e) => setNewVariant({ ...newVariant, offerPrice: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Stock inicial</label>
              <input
                type="number"
                min="0"
                className="form-control rounded-4"
                value={newVariant.stock}
                onChange={(e) => setNewVariant({ ...newVariant, stock: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" className="btn btn-light" onClick={() => setCreateVariantOpen(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary fw-semibold px-4">Crear variante</button>
          </div>
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal
        open={Boolean(stockTarget)}
        onClose={() => setStockTarget(null)}
        title={stockTarget ? `Ajustar stock de ${stockTarget.productName}` : ''}
      >
        {stockTarget && (
          <div>
            <div className="mb-3">
              <label className="form-label fw-semibold">
                Cantidad actual: <span className="fw-bold">{stockTarget.stock}</span>
              </label>
              <input
                type="number"
                className="form-control rounded-4 mt-2"
                min="1"
                value={stockAmount}
                onChange={(e) => setStockAmount(e.target.value)}
                required
              />
            </div>
            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-primary fw-semibold px-4"
                onClick={() => handleAdjustStock('increase')}
              >
                Aumentar
              </button>
              <button
                type="button"
                className="btn btn-danger fw-semibold px-4"
                onClick={() => handleAdjustStock('decrease')}
              >
                Disminuir
              </button>
              <button type="button" className="btn btn-light fw-semibold px-4" onClick={() => setStockTarget(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Quick Offer Modal */}
      <Modal
        open={Boolean(offerTarget)}
        onClose={() => setOfferTarget(null)}
        title={offerTarget ? `Oferta · ${offerTarget.productName} (${offerTarget.size})` : ''}
      >
        {offerTarget && (
          <form onSubmit={handleSaveOffer}>
            <div className="p-3 bg-secondary rounded-4 mb-3">
              <div className="small text-muted">Precio normal</div>
              <div className="fw-bold fs-5">{formatCurrency(offerTarget.price)}</div>
            </div>

            <div className="btn-group w-100 mb-3">
              <button
                type="button"
                className={`btn ${offerMode === 'percent' ? 'btn-primary' : 'btn-outline-secondary'}`}
                onClick={() => setOfferMode('percent')}
              >
                Descuento %
              </button>
              <button
                type="button"
                className={`btn ${offerMode === 'price' ? 'btn-primary' : 'btn-outline-secondary'}`}
                onClick={() => setOfferMode('price')}
              >
                Precio fijo $
              </button>
            </div>

            {offerMode === 'percent' ? (
              <div className="mb-3">
                <div className="d-flex flex-wrap gap-2 mb-2">
                  {[10, 15, 20, 25, 30].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      className={`btn btn-sm rounded-pill ${
                        Number(offerPercent) === pct ? 'btn-primary' : 'btn-outline-dark'
                      }`}
                      onClick={() => setOfferPercent(pct)}
                    >
                      -{pct}%
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="1"
                  max="90"
                  className="form-control rounded-4"
                  value={offerPercent}
                  onChange={(e) => setOfferPercent(e.target.value)}
                  required
                />
              </div>
            ) : (
              <div className="mb-3">
                <label className="form-label fw-semibold">Nuevo precio oferta ($ COP)</label>
                <input
                  type="number"
                  min="1"
                  className="form-control rounded-4"
                  value={offerFixedPrice}
                  onChange={(e) => setOfferFixedPrice(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="d-flex justify-content-between gap-2 mt-4">
              {offerTarget.offerPrice !== null && offerTarget.offerPrice !== undefined ? (
                <button type="button" className="btn btn-outline-danger" onClick={handleClearOffer}>
                  Quitar oferta
                </button>
              ) : (
                <span />
              )}
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-light" onClick={() => setOfferTarget(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary px-4">Aplicar</button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Editar producto y variante"
        sizeClass="modal-lg"
      >
        <form onSubmit={handleEditSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold">Nombre</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Categoría</label>
              <select
                className="form-select rounded-4"
                value={editForm.categoryId}
                onChange={(e) => setEditForm({ ...editForm, categoryId: e.target.value })}
                required
              >
                {inventory.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Proveedor</label>
              <select
                className="form-select rounded-4"
                value={editForm.supplierId}
                onChange={(e) => setEditForm({ ...editForm, supplierId: e.target.value })}
              >
                <option value="">Sin proveedor</option>
                {(inventory.suppliers || []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Imagen (URL o ruta local)</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={editForm.image}
                onChange={(e) => setEditForm({ ...editForm, image: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Tamaño</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={editForm.size}
                onChange={(e) => setEditForm({ ...editForm, size: e.target.value })}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Precio</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="form-control rounded-4"
                value={editForm.price}
                onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Precio oferta (opcional)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="form-control rounded-4"
                value={editForm.offerPrice}
                onChange={(e) => setEditForm({ ...editForm, offerPrice: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Stock</label>
              <input
                type="number"
                min="0"
                className="form-control rounded-4"
                value={editForm.stock}
                onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="submit" className="btn btn-primary fw-semibold px-4">Guardar cambios</button>
            <button type="button" className="btn btn-light fw-semibold px-4" onClick={() => setEditTarget(null)}>
              Cancelar
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Eliminar variante"
        headerClassName="bg-danger text-white"
      >
        {deleteTarget && (
          <div>
            <p className="mb-4">
              ¿Seguro que deseas eliminar la variante{' '}
              <span className="fw-bold">{deleteTarget.productName} ({deleteTarget.size})</span>?
            </p>
            <div className="d-flex justify-content-end gap-2">
              <button type="button" className="btn btn-danger fw-semibold px-4" onClick={handleDeleteConfirm}>
                Confirmar
              </button>
              <button type="button" className="btn btn-light fw-semibold px-4" onClick={() => setDeleteTarget(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
