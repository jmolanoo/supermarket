import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  checkoutCartRequest,
  getCartRequest,
  getWompiConfigRequest,
  initWompiCheckoutRequest,
  removeCartItemsRequest,
  updateCartItemQuantityRequest,
} from '../../api/cart';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import ProductCard from '../../components/common/ProductCard';
import Modal from '../../components/common/Modal';
import { formatCurrency, onImageError } from '../../utils/formatCurrency';

let wompiWidgetPromise = null;
function loadWompiWidgetScript() {
  if (typeof window === 'undefined') return Promise.reject();
  if (window.WidgetCheckout) return Promise.resolve();
  if (!wompiWidgetPromise) {
    wompiWidgetPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.wompi.co/widget.js';
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return wompiWidgetPromise;
}

export default function CartPage() {
  const { user } = useAuth();
  const { setCartCount } = useCart();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [updatingIds, setUpdatingIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [paying, setPaying] = useState(false);
  const [wompiConfig, setWompiConfig] = useState({ enabled: false, configured: false, environment: 'SANDBOX' });
  const initialSelectionAppliedRef = useRef(false);

  const loadCart = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await getCartRequest();
      const loadedItems = data.items || [];
      setItems(loadedItems);
      setRecommendedProducts(data.recommendedProducts || []);
      setCartCount(data.itemCount || 0);
      setSelectedIds((prev) => {
        if (!initialSelectionAppliedRef.current) {
          initialSelectionAppliedRef.current = true;
          return loadedItems.map((item) => item.cartItemId);
        }
        return prev.filter((id) => loadedItems.some((item) => item.cartItemId === id));
      });
    } catch {
      setErrorMessage('No se pudo cargar tu carrito.');
    } finally {
      setLoading(false);
    }
  }, [user, setCartCount]);

  useEffect(() => {
    document.title = 'Carrito | Supermarket';
    loadCart();
    getWompiConfigRequest()
      .then(({ data }) => {
        setWompiConfig(data || { enabled: false, configured: false });
        if (data?.enabled && data?.configured) {
          setPaymentMethod('wompi');
        }
      })
      .catch(() => {});
  }, [loadCart]);

  const total = useMemo(() => {
    const anyChecked = selectedIds.length > 0;
    return items.reduce((acc, item) => {
      if (!anyChecked || selectedIds.includes(item.cartItemId)) {
        return acc + Number(item.unitPrice) * Number(item.quantity);
      }
      return acc;
    }, 0);
  }, [items, selectedIds]);

  const toggleItem = (cartItemId) => {
    setSelectedIds((prev) =>
      prev.includes(cartItemId) ? prev.filter((id) => id !== cartItemId) : [...prev, cartItemId]
    );
  };

  const handleQuantityChange = async (item, delta) => {
    const nextQty = item.quantity + delta;
    if (nextQty < 1) return;
    if (item.stock > 0 && nextQty > item.stock) {
      setErrorMessage(`Solo hay ${item.stock} unidades disponibles de este producto.`);
      return;
    }

    setErrorMessage('');
    setUpdatingIds((prev) => [...prev, item.cartItemId]);

    try {
      const { data } = await updateCartItemQuantityRequest(item.cartItemId, nextQty);
      setItems((prev) =>
        prev.map((row) =>
          row.cartItemId === item.cartItemId
            ? {
                ...row,
                quantity: data.quantity,
                unitPrice: data.unitPrice,
                subtotal: data.subtotal,
                stock: data.availableStock,
              }
            : row
        )
      );
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo actualizar la cantidad.');
    } finally {
      setUpdatingIds((prev) => prev.filter((id) => id !== item.cartItemId));
    }
  };

  const handleRemoveSelected = async () => {
    if (selectedIds.length === 0) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const { data } = await removeCartItemsRequest(selectedIds);
      setSuccessMessage(data.message || 'Productos eliminados del carrito.');
      setSelectedIds([]);
      await loadCart();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudieron eliminar los productos.');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    setErrorMessage('');
    setPaying(true);
    try {
      if (paymentMethod === 'wompi') {
        const { data: wompiInit } = await initWompiCheckoutRequest(selectedIds, address);
        setBuyModalOpen(false);
        setAddress('');
        setSelectedIds([]);
        await loadCart();

        try {
          await loadWompiWidgetScript();
          if (window.WidgetCheckout) {
            const checkout = new window.WidgetCheckout({
              currency: wompiInit.currency,
              amountInCents: wompiInit.amountInCents,
              reference: wompiInit.reference,
              publicKey: wompiInit.publicKey,
              signature: { integrity: wompiInit.integritySignature },
              redirectUrl: wompiInit.redirectUrl,
              customerData: {
                email: wompiInit.customerEmail,
                fullName: wompiInit.customerName,
              },
            });
            checkout.open((result) => {
              const tx = result?.transaction;
              if (tx?.id) {
                navigate(`/pago/wompi-resultado?id=${encodeURIComponent(tx.id)}`);
              } else {
                setSuccessMessage(`Pedido #${wompiInit.orderId} (${wompiInit.reference}) creado en espera de pago.`);
              }
            });
            return;
          }
        } catch {
          // Fall back to official Wompi Web Checkout URL
        }
        window.location.assign(wompiInit.checkoutUrl);
        return;
      }

      await checkoutCartRequest(selectedIds, address, paymentMethod);
      setBuyModalOpen(false);
      setAddress('');
      setSelectedIds([]);
      setSuccessModalOpen(true);
      await loadCart();
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo completar el pedido.');
      setBuyModalOpen(false);
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="container my-5">
      <div className="bg-secondary rounded-4 p-4">
        {errorMessage && <div className="alert alert-danger rounded-4 mb-3">{errorMessage}</div>}
        {successMessage && (
          <div className="alert alert-success rounded-4 mb-3">{successMessage}</div>
        )}

        {!user ? (
          <div className="text-center py-5">
            <h4 className="text-muted mb-3">Debes iniciar sesión para ver o comprar productos.</h4>
            <Link
              to="/autenticacion/iniciar-sesion"
              className="btn btn-primary rounded-4 px-4"
            >
              Ir a iniciar sesión
            </Link>
          </div>
        ) : loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status" />
          </div>
        ) : (
          <div>
            <h2 className="mb-4 text-dark">Tu carrito</h2>
            {items.length > 0 ? (
              <div>
                <div className="d-flex align-items-center justify-content-between bg-white rounded-4 px-3 py-2 mb-3 shadow-sm">
                  <label className="form-check d-flex align-items-center gap-2 mb-0 fw-semibold">
                    <input
                      type="checkbox"
                      className="form-check-input border-dark mt-0"
                      checked={items.length > 0 && selectedIds.length === items.length}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? items.map((i) => i.cartItemId) : [])
                      }
                    />
                    <span>
                      Seleccionar todos ({selectedIds.length} de {items.length})
                    </span>
                  </label>
                  <small className="text-muted">
                    {selectedIds.length === 0
                      ? 'Marca los productos que deseas comprar'
                      : `${selectedIds.length} seleccionado(s)`}
                  </small>
                </div>

                {items.map((item) => {
                  const busy = updatingIds.includes(item.cartItemId);
                  return (
                    <div
                      key={item.cartItemId}
                      className="bg-white rounded-4 p-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-3 shadow-sm"
                    >
                      <input
                        type="checkbox"
                        name="selectedItems"
                        checked={selectedIds.includes(item.cartItemId)}
                        onChange={() => toggleItem(item.cartItemId)}
                        className="form-check-input me-3 border-dark"
                      />

                      <img
                        src={item.image}
                        loading="lazy"
                        onError={onImageError}
                        alt={item.productName}
                        className="rounded-3 me-3"
                        style={{ width: '100px', height: '100px', objectFit: 'contain' }}
                      />

                      <div className="flex-grow-1 ms-3">
                        <div className="fs-5 fw-semibold text-dark mb-1">{item.productName}</div>
                        <div className="fst-italic text-muted mb-1">{item.size}</div>
                        <div className="fw-semibold text-dark">
                          {formatCurrency(item.unitPrice)}
                        </div>
                      </div>

                      <div className="d-flex align-items-center border rounded-pill px-2 py-1 bg-light">
                        <button
                          type="button"
                          disabled={busy || item.quantity <= 1}
                          onClick={() => handleQuantityChange(item, -1)}
                          className="btn p-0 bg-transparent border-0 fs-5 d-flex align-items-center justify-content-center"
                        >
                          −
                        </button>
                        <input
                          type="text"
                          value={item.quantity}
                          readOnly
                          className="form-control-plaintext text-center fw-medium mx-2"
                          style={{ width: '3rem' }}
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleQuantityChange(item, 1)}
                          className="btn p-0 bg-transparent border-0 fs-5 d-flex align-items-center justify-content-center"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}

                <div className="mt-4 text-end fw-bold fs-5 text-dark">
                  Total: {formatCurrency(total)}
                </div>

                <div className="d-flex justify-content-between mt-3">
                  <button
                    type="button"
                    className="btn btn-danger rounded-4 px-4 py-2"
                    disabled={selectedIds.length === 0}
                    onClick={handleRemoveSelected}
                  >
                    Eliminar del carrito
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary rounded-4 px-4 py-2"
                    disabled={selectedIds.length === 0}
                    onClick={() => setBuyModalOpen(true)}
                  >
                    Comprar ahora
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-5">
                <h4 className="text-muted mb-3">Tu carrito está vacío.</h4>
                <Link to="/inicio" className="btn btn-primary rounded-4 px-4">
                  Ver productos
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {recommendedProducts.length > 0 && (
        <div className="container my-5">
          <h3 className="fw-bolder fs-2 text-dark mb-4">Productos recomendados</h3>
          <div className="row g-4">
            {recommendedProducts.map((rec) => (
              <div className="col-12 col-sm-6 col-lg-4" key={rec.id}>
                <ProductCard product={rec} />
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={buyModalOpen}
        onClose={() => setBuyModalOpen(false)}
        title="Completar pedido"
        headerClassName="bg-white text-dark"
      >
        <form onSubmit={handleCheckout}>
          <div className="mb-3">
            <label className="form-label">Dirección de entrega</label>
            <input
              type="text"
              className="form-control rounded-3"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold">Método de pago</label>
            <div className="d-grid gap-2">
              <label
                aria-disabled={!wompiConfig.enabled}
                onClick={(e) => {
                  if (!wompiConfig.enabled) e.preventDefault();
                }}
                className={`border rounded-4 p-3 d-flex align-items-start gap-2 ${
                  paymentMethod === 'wompi' ? 'bg-secondary border-success' : 'bg-white'
                } ${!wompiConfig.enabled ? 'opacity-50' : ''}`}
                style={{ cursor: wompiConfig.enabled ? 'pointer' : 'not-allowed' }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  className="form-check-input mt-1"
                  value="wompi"
                  disabled={!wompiConfig.enabled}
                  checked={paymentMethod === 'wompi'}
                  onChange={(e) => {
                    if (wompiConfig.enabled) setPaymentMethod(e.target.value);
                  }}
                />
                <div>
                  <div className="fw-bold d-flex align-items-center gap-2">
                    <span>Wompi (Tarjeta, PSE, Nequi, Bancolombia)</span>
                    <span
                      className="badge rounded-pill"
                      style={{ backgroundColor: 'var(--bs-primary)', color: 'var(--brand-ink)' }}
                    >
                      {wompiConfig.enabled ? wompiConfig.environment : 'No disponible'}
                    </span>
                  </div>
                  <small className="text-muted">
                    {wompiConfig.enabled
                      ? 'Checkout oficial cifrado con firma de integridad SHA-256.'
                      : 'No disponible temporalmente.'}
                  </small>
                </div>
              </label>

              <label
                className={`border rounded-4 p-3 d-flex align-items-start gap-2 ${
                  paymentMethod === 'efectivo' ? 'bg-secondary border-success' : 'bg-white'
                }`}
                style={{ cursor: 'pointer' }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  className="form-check-input mt-1"
                  value="efectivo"
                  checked={paymentMethod === 'efectivo'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                <div>
                  <div className="fw-bold">Efectivo (Pago contra entrega)</div>
                  <small className="text-muted">Paga en efectivo al recibir tu domicilio.</small>
                </div>
              </label>
            </div>
          </div>
          <button
            type="submit"
            disabled={paying || (paymentMethod === 'wompi' && !wompiConfig.enabled)}
            className="btn btn-primary w-100 rounded-4 py-2 fw-bold"
          >
            {paying
              ? 'Procesando...'
              : paymentMethod === 'wompi'
                ? 'Pagar con Wompi'
                : 'Realizar pedido'}
          </button>
        </form>
      </Modal>

      <Modal open={successModalOpen} onClose={() => setSuccessModalOpen(false)}>
        <div className="text-center p-2">
          <h4 className="text-success mb-3">Pedido realizado exitosamente</h4>
          <button
            type="button"
            className="btn btn-primary rounded-pill px-4"
            onClick={() => setSuccessModalOpen(false)}
          >
            Aceptar
          </button>
        </div>
      </Modal>
    </div>
  );
}
