import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminUsersRequest, updateAdminUserRequest } from '../../api/admin';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/formatCurrency';

function formatShortDate(iso) {
  if (!iso) return 'Sin pedidos';
  return new Date(iso).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'ROLE_CLIENT' });
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      const { data } = await getAdminUsersRequest();
      setUsers(data || []);
    } catch {
      setErrorMessage('No se pudieron cargar los usuarios.');
    }
  }, []);

  useEffect(() => {
    document.title = 'Usuarios | Supermarket Admin';
    loadUsers();
  }, [loadUsers]);

  const kpis = useMemo(() => {
    const clients = users.filter((u) => u.role === 'ROLE_CLIENT');
    const admins = users.filter((u) => u.role === 'ROLE_ADMINISTRATOR');
    const topBuyer = [...clients].sort((a, b) => Number(b.totalSpent || 0) - Number(a.totalSpent || 0))[0];
    return {
      total: users.length,
      clientsCount: clients.length,
      adminsCount: admins.length,
      topBuyer,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = users.filter((u) => {
      const matchesSearch =
        !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const roleGroup = u.role === 'ROLE_ADMINISTRATOR' ? 'admins' : 'clientes';
      const matchesRole = roleFilter === 'all' || roleFilter === roleGroup;
      return matchesSearch && matchesRole;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'spent') return Number(b.totalSpent || 0) - Number(a.totalSpent || 0);
      if (sortBy === 'orders') return (b.totalOrders || 0) - (a.totalOrders || 0);
      return a.name.localeCompare(b.name);
    });
  }, [users, searchTerm, roleFilter, sortBy]);

  const handleOpenEdit = (u) => {
    setEditTarget(u);
    setEditForm({ name: u.name, email: u.email, role: u.role });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await updateAdminUserRequest(editTarget.id, editForm);
      setSuccessMessage(data.message);
      setEditTarget(null);
      await loadUsers();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo actualizar el usuario.');
    }
  };

  return (
    <>
      <div className="mb-4">
        <h2 className="fw-bolder mb-1">Gestión de Usuarios</h2>
        <p className="text-muted small mb-0">
          Visualiza actividad de compra por cliente, roles del sistema y administración de cuentas.
        </p>
      </div>

      {successMessage && <div className="alert alert-success rounded-4">{successMessage}</div>}
      {errorMessage && <div className="alert alert-danger rounded-4">{errorMessage}</div>}

      <div className="admin-kpi-strip mb-4">
        <div className="admin-kpi-grid admin-kpi-grid--4">
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-people-fill" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Usuarios totales</div>
              <div className="admin-kpi-value">{kpis.total}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-bag-heart-fill" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Clientes</div>
              <div className="admin-kpi-value">{kpis.clientsCount}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-shield-lock-fill" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Administradores</div>
              <div className="admin-kpi-value">{kpis.adminsCount}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-trophy-fill" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Mayor comprador</div>
              <div className="fw-bold text-dark text-truncate">{kpis.topBuyer ? kpis.topBuyer.name : '—'}</div>
              <small className="text-success fw-bold">
                {kpis.topBuyer ? formatCurrency(kpis.topBuyer.totalSpent) : ''}
              </small>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-panel-card mb-3">
        <div className="row g-2">
          <div className="col-md-6">
            <div className="input-group">
              <span className="input-group-text rounded-start-pill"><i className="bi bi-search" /></span>
              <input
                type="text"
                className="form-control rounded-end-pill"
                placeholder="Buscar usuario o correo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-3">
            <select
              className="form-select rounded-pill"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">Todos los roles</option>
              <option value="clientes">Clientes</option>
              <option value="admins">Administradores</option>
            </select>
          </div>
          <div className="col-md-3">
            <select
              className="form-select rounded-pill"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="name">Ordenar: Nombre</option>
              <option value="spent">Mayor gasto total</option>
              <option value="orders">Más pedidos</option>
            </select>
          </div>
        </div>
      </div>

      <div className="admin-panel-card">
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead className="table-light">
              <tr>
                <th>Usuario</th>
                <th>Email</th>
                <th>Rol</th>
                <th className="text-center">Pedidos</th>
                <th className="text-end">Total gastado</th>
                <th>Última compra</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="fw-bold text-dark">{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span
                      className={`badge rounded-pill ${
                        u.role === 'ROLE_ADMINISTRATOR'
                          ? 'bg-dark text-white'
                          : 'bg-secondary text-dark'
                      }`}
                    >
                      {u.role === 'ROLE_ADMINISTRATOR' ? 'Administrador' : 'Cliente'}
                    </span>
                  </td>
                  <td className="text-center">
                    <span className="badge rounded-pill" style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}>
                      {u.totalOrders || 0} ({u.completedOrders || 0} ok)
                    </span>
                  </td>
                  <td className="text-end fw-bold">{formatCurrency(u.totalSpent || 0)}</td>
                  <td className="small text-muted">{formatShortDate(u.lastOrderDate)}</td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm rounded-pill px-3"
                      aria-label="Editar usuario"
                      onClick={() => handleOpenEdit(u)}
                    >
                      <i className="bi bi-pencil me-1" /> Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Editar usuario"
      >
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="editUserName" className="form-label fw-semibold">Nombre</label>
            <input
              type="text"
              className="form-control rounded-4"
              id="editUserName"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="editUserEmail" className="form-label fw-semibold">Email</label>
            <input
              type="email"
              className="form-control rounded-4"
              id="editUserEmail"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="editUserRole" className="form-label fw-semibold">Rol</label>
            <select
              className="form-select rounded-4"
              id="editUserRole"
              value={editForm.role}
              onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
              required
            >
              <option value="ROLE_ADMINISTRATOR">Administrador</option>
              <option value="ROLE_CLIENT">Cliente</option>
            </select>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-light" onClick={() => setEditTarget(null)}>
              Cerrar
            </button>
            <button type="submit" className="btn btn-primary fw-semibold px-4">
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
