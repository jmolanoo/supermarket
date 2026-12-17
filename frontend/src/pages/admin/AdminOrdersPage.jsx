import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminOrdersRequest, markOrderDoneRequest } from '../../api/admin';
import Modal from '../../components/common/Modal';
import { formatCurrency, onImageError } from '../../utils/formatCurrency';

const PAGE_SIZE = 15;

function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [page, setPage] = useState(0);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadOrders = useCallback(async () => {
    try {
      const { data } = await getAdminOrdersRequest();
      setOrders(data || []);
    } catch {
      setErrorMessage('No se pudieron cargar los pedidos.');
    }
  }, []);

  useEffect(() => {
    document.title = 'Pedidos | Supermarket Admin';
    loadOrders();
  }, [loadOrders]);

  const handleMarkDone = async (orderId) => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await markOrderDoneRequest(orderId);
      setSuccessMessage(data.message);
      setSelectedOrder(null);
      await loadOrders();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo actualizar el pedido.');
    }
  };

  const pendingOrders = useMemo(() => orders.filter((o) => o.status === 'PENDING'), [orders]);
  const doneOrders = useMemo(() => orders.filter((o) => o.status === 'DONE'), [orders]);

  const pendingSum = useMemo(
    () => pendingOrders.reduce((acc, o) => acc + Number(o.total || 0), 0),
    [pendingOrders]
  );
  const doneSum = useMemo(
    () => doneOrders.reduce((acc, o) => acc + Number(o.total || 0), 0),
    [doneOrders]
  );

  const paymentMethods = useMemo(
    () => Array.from(new Set(orders.map((o) => o.paymentMethod).filter(Boolean))).sort(),
    [orders]
  );

  const baseList = activeTab === 'pending' ? pendingOrders : activeTab === 'done' ? doneOrders : orders;

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return baseList.filter((o) => {
      const matchesQ =
        !q ||
        String(o.id).includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.address || '').toLowerCase().includes(q);
      const matchesPm = paymentFilter === 'all' || o.paymentMethod === paymentFilter;
      return matchesQ && matchesPm;
    });
  }, [baseList, searchTerm, paymentFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleOrders = filteredOrders.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  return (
    <>
      <div className="mb-4">
        <h2 className="fw-bolder mb-1">Gestión de Pedidos</h2>
        <p className="text-muted small mb-0">
          Supervisa órdenes pendientes, ingresos completados y detalle de despacho.
        </p>
      </div>

      {successMessage && <div className="alert alert-success rounded-4">{successMessage}</div>}
      {errorMessage && <div className="alert alert-danger rounded-4">{errorMessage}</div>}

      <div className="admin-kpi-strip mb-4">
        <div className="admin-kpi-grid admin-kpi-grid--3">
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-cart-check-fill" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Pedidos totales</div>
              <div className="admin-kpi-value">{orders.length}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-hourglass-split" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Pendientes ({pendingOrders.length})</div>
              <div className="admin-kpi-value">{formatCurrency(pendingSum)}</div>
            </div>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-icon"><i className="bi bi-cash-coin" /></span>
            <div className="min-w-0">
              <div className="small text-muted fw-semibold">Realizados ({doneOrders.length})</div>
              <div className="admin-kpi-value">{formatCurrency(doneSum)}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {[
          { key: 'pending', label: 'Pendientes', count: pendingOrders.length },
          { key: 'done', label: 'Realizados', count: doneOrders.length },
          { key: 'all', label: 'Todos', count: orders.length },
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
        <div className="row g-2">
          <div className="col-md-8">
            <div className="input-group">
              <span className="input-group-text rounded-start-pill"><i className="bi bi-search" /></span>
              <input
                type="text"
                className="form-control rounded-end-pill"
                placeholder="Buscar por # pedido, cliente o dirección..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select rounded-pill"
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="all">Todos los métodos de pago</option>
              {paymentMethods.map((pm) => (
                <option key={pm} value={pm}>{pm}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="admin-panel-card">
        {visibleOrders.length === 0 ? (
          <p className="text-muted text-center my-4 mb-0">No hay pedidos que coincidan con el filtro.</p>
        ) : (
          <div className="d-grid gap-3">
            {visibleOrders.map((order) => (
              <div
                key={order.id}
                className="border rounded-4 p-3 d-flex flex-wrap justify-content-between align-items-center gap-3 bg-light-subtle"
              >
                <div className="d-flex align-items-center gap-3">
                  <span
                    className={`rounded-circle flex-shrink-0 ${
                      order.status === 'PENDING' ? 'status-pending' : 'status-done'
                    }`}
                    style={{ width: '14px', height: '14px' }}
                  />
                  <div>
                    <div className="fw-bold d-flex flex-wrap align-items-center gap-2">
                      <span>Pedido #{order.id} · {order.customerName}</span>
                      {order.paymentReference && (
                        <span className="badge rounded-pill bg-secondary text-dark font-monospace">
                          {order.paymentReference} · {order.paymentStatus || 'PENDING'}
                        </span>
                      )}
                    </div>
                    <small className="text-muted d-block">
                      {formatDateTime(order.date)} · {order.address} · <strong>{order.paymentMethod}</strong>
                    </small>
                    <span className="fw-bolder text-dark">{formatCurrency(order.total)}</span>
                    <small className="text-muted ms-2">({order.details?.length || 0} productos)</small>
                  </div>
                </div>

                <div className="d-flex gap-2">
                  {order.status === 'PENDING' && (
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm rounded-pill px-3 fw-semibold"
                      onClick={() => handleMarkDone(order.id)}
                    >
                      <i className="bi bi-check2-circle me-1" /> Marcar realizado
                    </button>
                  )}
                  <button
                    className="btn btn-primary btn-sm rounded-pill px-3"
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                  >
                    Ver detalles
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
            <small className="text-muted">
              Mostrando {visibleOrders.length} de {filteredOrders.length} pedidos (página {safePage + 1} de {totalPages})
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
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Pedido N° ${selectedOrder.id}` : ''}
        sizeClass="modal-lg"
        footer={
          selectedOrder && (
            <div className="d-flex justify-content-between align-items-center w-100">
              <div>
                {selectedOrder.status === 'PENDING' && (
                  <button
                    type="button"
                    className="btn btn-primary text-dark fw-semibold px-4"
                    onClick={() => handleMarkDone(selectedOrder.id)}
                  >
                    Marcar como realizado
                  </button>
                )}
              </div>
              <button
                type="button"
                className="btn btn-light fw-semibold px-4"
                onClick={() => setSelectedOrder(null)}
              >
                Cerrar
              </button>
            </div>
          )
        }
      >
        {selectedOrder && (
          <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
            <div className="p-3 mb-4 bg-light rounded-4 shadow-sm">
              <div className="row">
                <div className="col-md-6">
                  <p className="mb-2"><strong>Cliente:</strong> {selectedOrder.customerName}</p>
                  <p className="mb-2"><strong>Dirección:</strong> {selectedOrder.address}</p>
                  <p className="mb-0"><strong>Método de pago:</strong> {selectedOrder.paymentMethod}</p>
                </div>
                <div className="col-md-6 text-md-end mt-3 mt-md-0">
                  <p className="mb-2"><strong>Fecha:</strong> {formatDateTime(selectedOrder.date)}</p>
                  <p className="mb-2">
                    <strong>Estado:</strong>{' '}
                    <span
                      className={
                        selectedOrder.status === 'PENDING'
                          ? 'text-warning fw-semibold'
                          : 'text-success fw-semibold'
                      }
                    >
                      {selectedOrder.status === 'PENDING' ? 'Pendiente' : 'Realizado'}
                    </span>
                  </p>
                  {selectedOrder.paymentReference && (
                    <p className="mb-1 small">
                      <strong>Referencia:</strong>{' '}
                      <span className="font-monospace">{selectedOrder.paymentReference}</span>{' '}
                      ({selectedOrder.paymentStatus || 'PENDING'})
                    </p>
                  )}
                  {selectedOrder.gatewayTransactionId && (
                    <p className="mb-0 small">
                      <strong>ID Transacción:</strong>{' '}
                      <span className="font-monospace">{selectedOrder.gatewayTransactionId}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            <h6 className="fw-bold mb-3">Productos del pedido</h6>
            <div className="order-items-container">
              {selectedOrder.details?.map((detail) => (
                <div
                  key={detail.id}
                  className="d-flex align-items-center border rounded-4 p-3 mb-2"
                >
                  <img
                    src={detail.image}
                    loading="lazy"
                    onError={onImageError}
                    alt={detail.productName}
                    className="rounded me-3"
                    style={{ width: '65px', height: '65px', objectFit: 'contain' }}
                  />
                  <div className="flex-grow-1">
                    <p className="mb-0 fw-semibold">{detail.productName}</p>
                    <small className="text-muted">Tamaño: {detail.size}</small>
                    <br />
                    <small className="text-muted">
                      Precio unitario: {formatCurrency(detail.unitPrice)}
                    </small>
                  </div>
                  <div className="text-end">
                    <p className="mb-0"><strong>Cant:</strong> {detail.amount}</p>
                    <p className="mb-0 text-muted fw-semibold">
                      Subtotal: {formatCurrency(detail.subtotal)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-end mt-3">
              <h5 className="fw-bold">Total: {formatCurrency(selectedOrder.total)}</h5>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
