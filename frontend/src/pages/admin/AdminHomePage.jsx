import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboardRequest } from '../../api/admin';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, onImageError } from '../../utils/formatCurrency';
import {
  CategorySalesBars,
  PaymentDonutChart,
  SalesTimelineChart,
} from '../../components/admin/AdminCharts';

export default function AdminHomePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const { data } = await getAdminDashboardRequest();
      setStats(data);
    } catch {
      setErrorMessage('No se pudieron cargar las estadísticas del panel.');
    }
  }, []);

  useEffect(() => {
    document.title = 'Dashboard | Supermarket Admin';
    loadDashboard();
  }, [loadDashboard]);

  if (!stats) {
    return (
      <div className="text-center my-5">
        {errorMessage ? (
          <div className="alert alert-danger rounded-4">{errorMessage}</div>
        ) : (
          <div className="spinner-border text-primary" role="status" />
        )}
      </div>
    );
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <span
            className="badge rounded-pill mb-2 px-3 py-2"
            style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}
          >
            CENTRO DE CONTROL · ANALÍTICA EN TIEMPO REAL
          </span>
          <h2 className="welcome-text mb-0">
            Bienvenido, <span>{user?.name || 'Administrador'}</span>
          </h2>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Link to="/admin/inventario" className="btn btn-primary rounded-pill btn-sm px-3">
            <i className="bi bi-box-seam me-1" /> Inventario
          </Link>
          <Link to="/admin/ofertas" className="btn btn-outline-dark rounded-pill btn-sm px-3 fw-semibold">
            <i className="bi bi-tag me-1" /> Ofertas ({stats.activeOffersCount})
          </Link>
          <Link to="/admin/proveedores" className="btn btn-outline-dark rounded-pill btn-sm px-3 fw-semibold">
            <i className="bi bi-truck me-1" /> Proveedores ({stats.totalSuppliers})
          </Link>
        </div>
      </div>

      {errorMessage && <div className="alert alert-danger rounded-4">{errorMessage}</div>}

      {/* Unified 6 Executive KPI Strip */}
      <div className="admin-kpi-strip mb-4">
        <div className="admin-kpi-grid admin-kpi-grid--3">
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon">
              <i className="bi bi-cash-stack" />
            </span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Ingresos completados</div>
              <div className="admin-kpi-value">{formatCurrency(stats.totalRevenue)}</div>
              <small className="text-muted">
                Pendiente por cobrar: <strong>{formatCurrency(stats.pendingRevenue)}</strong>
              </small>
            </div>
          </div>

          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon">
              <i className="bi bi-receipt-cutoff" />
            </span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Ticket promedio</div>
              <div className="admin-kpi-value">{formatCurrency(stats.averageTicket)}</div>
              <small className="text-muted">
                <strong>{stats.doneOrders}</strong> realizados · <strong>{stats.pendingOrders}</strong> pendientes
              </small>
            </div>
          </div>

          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon">
              <i className="bi bi-bag-check-fill" />
            </span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Unidades vendidas</div>
              <div className="admin-kpi-value">{stats.totalUnitsSold}</div>
              <small className="text-muted">
                En <strong>{stats.totalOrders}</strong> pedidos totales
              </small>
            </div>
          </div>

          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon">
              <i className="bi bi-tag-fill" />
            </span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Ofertas activas</div>
              <div className="admin-kpi-value">{stats.activeOffersCount}</div>
              <small className="text-muted">
                Catálogo total: <strong>{stats.totalProducts}</strong> productos
              </small>
            </div>
          </div>

          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon">
              <i className="bi bi-truck" />
            </span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Proveedores activos</div>
              <div className="admin-kpi-value">{stats.totalSuppliers}</div>
              <small className="text-muted">
                Stock bajo: <strong>{stats.lowStockVariants?.length || 0}</strong> · Agotados: <strong>{stats.outOfStockCount}</strong>
              </small>
            </div>
          </div>

          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon">
              <i className="bi bi-people-fill" />
            </span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Usuarios registrados</div>
              <div className="admin-kpi-value">{stats.totalUsers}</div>
              <small className="text-muted">Clientes y administradores</small>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-8">
          <div className="admin-panel-card h-100">
            <SalesTimelineChart data={stats.salesTimeline} />
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="admin-panel-card h-100">
            <h5 className="fw-bold mb-3">Métodos de pago</h5>
            <PaymentDonutChart data={stats.salesByPaymentMethod} totalRevenue={stats.totalRevenue} />
          </div>
        </div>
      </div>

      {/* Category Revenue & Top 10 Best Sellers */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-5">
          <div className="admin-panel-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Ventas por categoría</h5>
              <span className="badge rounded-pill bg-secondary text-dark">Ingresos &amp; %</span>
            </div>
            <CategorySalesBars data={stats.salesByCategory} />
          </div>
        </div>

        <div className="col-12 col-lg-7">
          <div className="admin-panel-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Top 10 productos más vendidos</h5>
              <Link to="/admin/inventario" className="small fw-bold text-decoration-none" style={{ color: 'var(--brand-forest)' }}>
                Ver inventario <i className="bi bi-arrow-right" />
              </Link>
            </div>

            {!stats.topSellingProducts || stats.topSellingProducts.length === 0 ? (
              <p className="text-muted mb-0">Sin ventas completadas todavía.</p>
            ) : (
              <div className="table-responsive" style={{ maxHeight: '340px', overflowY: 'auto' }}>
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light">
                    <tr>
                      <th>#</th>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th className="text-center">Vendidos</th>
                      <th className="text-end">Ingresos</th>
                      <th className="text-center">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.topSellingProducts.map((p, idx) => (
                      <tr key={p.productId}>
                        <td className="fw-bold text-muted">{idx + 1}</td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <img
                              src={p.image}
                              onError={onImageError}
                              alt={p.name}
                              className="rounded border bg-white p-1"
                              style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                            />
                            <div>
                              <div className="fw-bold text-dark">{p.name}</div>
                              <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                                {p.supplierName}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{p.categoryName}</td>
                        <td className="text-center">
                          <span className="badge rounded-pill" style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}>
                            {p.unitsSold} uds
                          </span>
                        </td>
                        <td className="text-end fw-bold">{formatCurrency(p.revenue)}</td>
                        <td className="text-center">
                          <span className={`badge rounded-pill ${p.currentStock < 10 ? 'bg-danger' : 'bg-success-subtle text-success'}`}>
                            {p.currentStock}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Low Stock Alerts + Recent Orders */}
      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <div className="admin-panel-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">
                <i className="bi bi-exclamation-triangle-fill text-warning me-2" />
                Productos por agotarse (stock &lt; 10)
              </h5>
              <span className="badge rounded-pill bg-danger-subtle text-danger">
                {stats.lowStockVariants?.length || 0} alertas
              </span>
            </div>

            {!stats.lowStockVariants || stats.lowStockVariants.length === 0 ? (
              <p className="text-muted mb-0">No hay productos con stock bajo.</p>
            ) : (
              <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                <table className="table align-middle table-hover mb-0 small">
                  <thead className="table-light">
                    <tr>
                      <th>Producto</th>
                      <th>Proveedor</th>
                      <th className="text-end">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.lowStockVariants.map((variant) => (
                      <tr key={variant.id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <img
                              src={variant.image}
                              loading="lazy"
                              onError={onImageError}
                              style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                              className="rounded border bg-white p-1"
                              alt={variant.productName}
                            />
                            <div>
                              <div className="fw-bold">{variant.productName}</div>
                              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                {variant.categoryName} · {variant.size}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="text-muted">{variant.supplierName || 'Sin proveedor'}</td>
                        <td className="text-end">
                          <span className="badge rounded-pill bg-danger">{variant.stock} uds</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="admin-panel-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Pedidos recientes</h5>
              <Link to="/admin/pedidos" className="small fw-bold text-decoration-none" style={{ color: 'var(--brand-forest)' }}>
                Gestionar pedidos <i className="bi bi-arrow-right" />
              </Link>
            </div>

            <div className="d-grid gap-2">
              {(stats.recentOrders || []).map((o) => (
                <div
                  key={o.id}
                  className="d-flex align-items-center justify-content-between p-2 rounded-4 border bg-light-subtle"
                >
                  <div>
                    <div className="fw-bold small">
                      #{o.id} · {o.customerName}
                    </div>
                    <small className="text-muted">
                      {o.itemsCount} producto(s) · {o.paymentMethod}
                    </small>
                  </div>
                  <div className="text-end">
                    <div className="fw-bold small">{formatCurrency(o.total)}</div>
                    <span
                      className={`badge rounded-pill ${
                        o.status === 'DONE' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-dark'
                      }`}
                    >
                      {o.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
