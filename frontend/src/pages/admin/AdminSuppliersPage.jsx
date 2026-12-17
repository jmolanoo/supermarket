import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  assignSupplierProductsRequest,
  createSupplierRequest,
  deleteSupplierRequest,
  getAdminInventoryRequest,
  getAdminSuppliersRequest,
  updateSupplierRequest,
} from '../../api/admin';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/formatCurrency';

const EMPTY_FORM = {
  name: '',
  nit: '',
  contactName: '',
  phone: '',
  email: '',
  city: '',
  address: '',
  categoryFocus: '',
  deliveryDays: 2,
  active: true,
  notes: '',
};

export default function AdminSuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedProductIds, setSelectedProductIds] = useState(new Set());
  const [assignSearch, setAssignSearch] = useState('');
  const [assignCatFilter, setAssignCatFilter] = useState('all');

  const loadData = useCallback(async () => {
    try {
      const [supRes, invRes] = await Promise.all([
        getAdminSuppliersRequest(),
        getAdminInventoryRequest(),
      ]);
      setSuppliers(supRes.data || []);
      setAllProducts(invRes.data?.products || []);
      setCategories(invRes.data?.categories || []);
    } catch {
      setErrorMessage('No se pudieron cargar los proveedores.');
    }
  }, []);

  useEffect(() => {
    document.title = 'Proveedores | Supermarket Admin';
    loadData();
  }, [loadData]);

  const filteredSuppliers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return suppliers.filter((s) => {
      const matchesQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.nit.toLowerCase().includes(q) ||
        s.contactName.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q);
      const matchesCat = specialtyFilter === 'all' || s.categoryFocus === specialtyFilter;
      return matchesQ && matchesCat;
    });
  }, [suppliers, searchTerm, specialtyFilter]);

  const kpis = useMemo(() => {
    const totalAssigned = suppliers.reduce((acc, s) => acc + (s.assignedProductsCount || 0), 0);
    const avgLead =
      suppliers.length > 0
        ? (suppliers.reduce((acc, s) => acc + (s.deliveryDays || 0), 0) / suppliers.length).toFixed(1)
        : '0';
    const topSupplier = [...suppliers].sort((a, b) => Number(b.totalRevenue || 0) - Number(a.totalRevenue || 0))[0];
    return { totalAssigned, avgLead, topSupplier };
  }, [suppliers]);

  const openCreateModal = () => {
    setEditingSupplier(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditModal = (s) => {
    setEditingSupplier(s);
    setForm({
      name: s.name || '',
      nit: s.nit || '',
      contactName: s.contactName || '',
      phone: s.phone || '',
      email: s.email || '',
      city: s.city || '',
      address: s.address || '',
      categoryFocus: s.categoryFocus || '',
      deliveryDays: s.deliveryDays ?? 2,
      active: Boolean(s.active),
      notes: s.notes || '',
    });
    setFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    const payload = { ...form, deliveryDays: Number(form.deliveryDays) };
    try {
      if (editingSupplier) {
        const { data } = await updateSupplierRequest(editingSupplier.id, payload);
        setSuccessMessage(data.message);
      } else {
        const { data } = await createSupplierRequest(payload);
        setSuccessMessage(data.message);
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo guardar el proveedor.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await deleteSupplierRequest(deleteTarget.id);
      setSuccessMessage(data.message);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo eliminar el proveedor.');
    }
  };

  const openAssignModal = (s) => {
    setAssignTarget(s);
    setSelectedProductIds(new Set(s.assignedProductIds || []));
    setAssignSearch('');
    setAssignCatFilter(s.categoryFocus || 'all');
  };

  const filteredModalProducts = useMemo(() => {
    const q = assignSearch.trim().toLowerCase();
    return allProducts.filter((p) => {
      const matchesQ = !q || p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q);
      const matchesCat = assignCatFilter === 'all' || p.categoryName === assignCatFilter;
      return matchesQ && matchesCat;
    });
  }, [allProducts, assignSearch, assignCatFilter]);

  const toggleProduct = (id) => {
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveAssignments = async () => {
    if (!assignTarget) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await assignSupplierProductsRequest(assignTarget.id, Array.from(selectedProductIds));
      setSuccessMessage(data.message);
      setAssignTarget(null);
      await loadData();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudieron asignar los productos.');
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="fw-bolder mb-1">Gestión de Proveedores</h2>
          <p className="text-muted small mb-0">
            Administra fichas comerciales, tiempos de entrega y productos suministrados por cada proveedor.
          </p>
        </div>

        <button type="button" className="btn btn-primary rounded-pill px-4" onClick={openCreateModal}>
          <i className="bi bi-plus-lg me-1" /> Nuevo proveedor
        </button>
      </div>

      {successMessage && <div className="alert alert-success rounded-4">{successMessage}</div>}
      {errorMessage && <div className="alert alert-danger rounded-4">{errorMessage}</div>}

      <div className="admin-kpi-strip mb-4">
        <div className="admin-kpi-grid admin-kpi-grid--4">
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-truck" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Proveedores registrados</div>
              <div className="admin-kpi-value">{suppliers.length}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-box2-heart-fill" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Productos asignados</div>
              <div className="admin-kpi-value">
                {kpis.totalAssigned} <small className="fs-6 text-muted">/ {allProducts.length}</small>
              </div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-clock-history" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Entrega promedio</div>
              <div className="admin-kpi-value">{kpis.avgLead} días</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-award-fill" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Mayor venta generada</div>
              <div className="fw-bold text-dark text-truncate">
                {kpis.topSupplier ? kpis.topSupplier.name : '—'}
              </div>
              <small className="text-success fw-bold">
                {kpis.topSupplier ? formatCurrency(kpis.topSupplier.totalRevenue) : ''}
              </small>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-panel-card mb-4">
        <div className="row g-2">
          <div className="col-md-7">
            <div className="input-group">
              <span className="input-group-text rounded-start-pill"><i className="bi bi-search" /></span>
              <input
                type="text"
                className="form-control rounded-end-pill"
                placeholder="Buscar por nombre, NIT, contacto o ciudad..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-5">
            <select
              className="form-select rounded-pill"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
            >
              <option value="all">Todas las especialidades</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {filteredSuppliers.map((s) => (
          <div className="col-12 col-xl-6" key={s.id}>
            <article className="admin-supplier-card d-flex flex-column justify-content-between">
              <div>
                <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <span
                        className="badge rounded-pill px-3"
                        style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}
                      >
                        {s.categoryFocus || 'Multicategoría'}
                      </span>
                      <span className={`badge rounded-pill ${s.active ? 'bg-success-subtle text-success' : 'bg-secondary text-dark'}`}>
                        {s.active ? 'Activo' : 'Inactivo'}
                      </span>
                      <small className="text-muted fw-semibold">NIT {s.nit}</small>
                    </div>
                    <h5 className="fw-bolder text-dark mb-0">{s.name}</h5>
                  </div>
                </div>

                <div className="row g-2 small text-muted my-2">
                  <div className="col-sm-6">
                    <i className="bi bi-person-badge me-1 text-dark" /> {s.contactName}
                  </div>
                  <div className="col-sm-6">
                    <i className="bi bi-telephone me-1 text-dark" /> {s.phone}
                  </div>
                  <div className="col-sm-6">
                    <i className="bi bi-envelope me-1 text-dark" /> {s.email}
                  </div>
                  <div className="col-sm-6">
                    <i className="bi bi-geo-alt me-1 text-dark" /> {s.city} · Entrega {s.deliveryDays}d
                  </div>
                </div>

                {s.notes && <p className="small text-muted fst-italic mb-3">{s.notes}</p>}

                <div className="row g-2 text-center bg-secondary rounded-4 p-2 mb-3">
                  <div className="col-4">
                    <div className="fw-bolder text-dark fs-5">{s.assignedProductsCount}</div>
                    <small className="text-muted">Productos</small>
                  </div>
                  <div className="col-4 border-start border-end">
                    <div className="fw-bolder text-dark fs-5">{s.totalUnitsSold}</div>
                    <small className="text-muted">Uds vendidas</small>
                  </div>
                  <div className="col-4">
                    <div className="fw-bolder text-success fs-6">{formatCurrency(s.totalRevenue)}</div>
                    <small className="text-muted">
                      {s.lowStockProductsCount > 0 ? `${s.lowStockProductsCount} stock bajo` : 'Stock OK'}
                    </small>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2 justify-content-end pt-2 border-top">
                <button
                  type="button"
                  className="btn btn-primary btn-sm rounded-pill px-3"
                  onClick={() => openAssignModal(s)}
                >
                  <i className="bi bi-boxes me-1" /> Asignar productos ({s.assignedProductsCount})
                </button>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm rounded-pill px-3"
                  onClick={() => openEditModal(s)}
                >
                  <i className="bi bi-pencil me-1" /> Editar
                </button>
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm rounded-pill px-3"
                  onClick={() => setDeleteTarget(s)}
                >
                  <i className="bi bi-trash" />
                </button>
              </div>
            </article>
          </div>
        ))}
      </div>

      {/* Create / Edit Supplier Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSupplier ? `Editar proveedor · ${editingSupplier.name}` : 'Registrar nuevo proveedor'}
        sizeClass="modal-lg"
      >
        <form onSubmit={handleFormSubmit}>
          <div className="row g-3">
            <div className="col-md-7">
              <label className="form-label fw-semibold">Razón social / Nombre</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="col-md-5">
              <label className="form-label fw-semibold">NIT</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={form.nit}
                onChange={(e) => setForm({ ...form, nit: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Persona de contacto</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Teléfono</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Correo electrónico</label>
              <input
                type="email"
                className="form-control rounded-4"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Ciudad</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Dirección</label>
              <input
                type="text"
                className="form-control rounded-4"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label fw-semibold">Categoría principal</label>
              <select
                className="form-select rounded-4"
                value={form.categoryFocus}
                onChange={(e) => setForm({ ...form, categoryFocus: e.target.value })}
              >
                <option value="">General</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label fw-semibold">Entrega (días)</label>
              <input
                type="number"
                min="1"
                max="60"
                className="form-control rounded-4"
                value={form.deliveryDays}
                onChange={(e) => setForm({ ...form, deliveryDays: e.target.value })}
                required
              />
            </div>
            <div className="col-12">
              <label className="form-label fw-semibold">Notas comerciales</label>
              <textarea
                rows="2"
                className="form-control rounded-4"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <div className="col-12">
              <div className="form-check">
                <input
                  id="supActiveCheck"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                <label className="form-check-label fw-semibold" htmlFor="supActiveCheck">
                  Proveedor activo
                </label>
              </div>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" className="btn btn-light" onClick={() => setFormOpen(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary fw-semibold px-4">
              Guardar proveedor
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Products Modal */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={assignTarget ? `Asignar productos · ${assignTarget.name}` : ''}
        sizeClass="modal-lg"
        footer={
          <div className="d-flex justify-content-between align-items-center w-100">
            <span className="small fw-bold text-dark">
              {selectedProductIds.size} producto(s) seleccionados
            </span>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-light" onClick={() => setAssignTarget(null)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-primary px-4" onClick={handleSaveAssignments}>
                Guardar asignaciones
              </button>
            </div>
          </div>
        }
      >
        {assignTarget && (
          <>
            <div className="row g-2 mb-3">
              <div className="col-md-6">
                <input
                  type="text"
                  className="form-control rounded-pill"
                  placeholder="Filtrar productos..."
                  value={assignSearch}
                  onChange={(e) => setAssignSearch(e.target.value)}
                />
              </div>
              <div className="col-md-4">
                <select
                  className="form-select rounded-pill"
                  value={assignCatFilter}
                  onChange={(e) => setAssignCatFilter(e.target.value)}
                >
                  <option value="all">Todas las categorías</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-2 d-grid">
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm rounded-pill"
                  onClick={() => {
                    const next = new Set(selectedProductIds);
                    filteredModalProducts.forEach((p) => next.add(p.id));
                    setSelectedProductIds(next);
                  }}
                >
                  Todos
                </button>
              </div>
            </div>

            <div className="border rounded-4 p-2" style={{ maxHeight: '380px', overflowY: 'auto' }}>
              {filteredModalProducts.map((p) => {
                const checked = selectedProductIds.has(p.id);
                const ownedByOther = p.supplierId && p.supplierId !== assignTarget.id;
                return (
                  <label
                    key={p.id}
                    className={`d-flex align-items-center justify-content-between p-2 rounded-3 mb-1 ${
                      checked ? 'bg-secondary' : ''
                    }`}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <input
                        type="checkbox"
                        className="form-check-input mt-0"
                        checked={checked}
                        onChange={() => toggleProduct(p.id)}
                      />
                      <span className="fw-semibold small">{p.name}</span>
                      <span className="badge rounded-pill bg-light text-dark border">{p.categoryName}</span>
                    </div>
                    {ownedByOther && (
                      <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                        Actual: {p.supplierName}
                      </small>
                    )}
                  </label>
                );
              })}
            </div>
          </>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Eliminar proveedor"
        headerClassName="bg-danger text-white"
      >
        {deleteTarget && (
          <div>
            <p className="mb-4">
              ¿Seguro que deseas eliminar a <strong>{deleteTarget.name}</strong>? Sus{' '}
              <strong>{deleteTarget.assignedProductsCount}</strong> productos asignados quedarán sin proveedor.
            </p>
            <div className="d-flex justify-content-end gap-2">
              <button type="button" className="btn btn-danger px-4" onClick={handleDeleteConfirm}>
                Confirmar
              </button>
              <button type="button" className="btn btn-light px-4" onClick={() => setDeleteTarget(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
