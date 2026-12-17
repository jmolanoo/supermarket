import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function AddToCartPill({ variantId, maxStock }) {
  const { user } = useAuth();
  const { addToCart, setLoginPromptOpen } = useCart();

  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState('');

  const available = Number(maxStock) || 0;
  const outOfStock = available <= 0 || !variantId;

  const stop = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDecrease = (e) => {
    stop(e);
    if (outOfStock || busy) return;
    setQty((prev) => (prev > 1 ? prev - 1 : 1));
  };

  const handleIncrease = (e) => {
    stop(e);
    if (outOfStock || busy) return;
    setQty((prev) => (prev < available ? prev + 1 : prev));
  };

  const handleAdd = async (e) => {
    stop(e);
    if (outOfStock || busy) return;

    if (!user) {
      setLoginPromptOpen(true);
      return;
    }

    setBusy(true);
    setStatusText('');
    try {
      await addToCart(variantId, qty);
      setStatusText('¡Añadido!');
      setQty(1);
      setTimeout(() => setStatusText(''), 1500);
    } catch (err) {
      setStatusText(err.response?.data?.error ? 'Sin stock' : 'Error');
      setTimeout(() => setStatusText(''), 1800);
    } finally {
      setBusy(false);
    }
  };

  if (outOfStock) {
    return (
      <div className="cart-action-pill opacity-75" onClick={stop}>
        <span className="px-3 py-1 small fw-semibold text-muted">Agotado</span>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column align-items-start gap-1" onClick={stop}>
      <div className="cart-action-pill" role="group" aria-label="Añadir al carrito">
        <button
          type="button"
          className="cart-pill-btn"
          aria-label="Disminuir cantidad"
          disabled={busy || qty <= 1}
          onClick={handleDecrease}
        >
          <i className="bi bi-dash-lg" />
        </button>

        <button
          type="button"
          className="cart-pill-btn cart-pill-center"
          aria-label="Añadir al carrito"
          disabled={busy}
          onClick={handleAdd}
        >
          {statusText ? (
            <span className="small fw-bold">{statusText}</span>
          ) : (
            <>
              <i className="bi bi-cart-plus-fill fs-6" />
              <span className="cart-pill-qty-badge">{qty}</span>
            </>
          )}
        </button>

        <button
          type="button"
          className="cart-pill-btn"
          aria-label="Aumentar cantidad"
          disabled={busy || qty >= available}
          onClick={handleIncrease}
        >
          <i className="bi bi-plus-lg" />
        </button>
      </div>
    </div>
  );
}
