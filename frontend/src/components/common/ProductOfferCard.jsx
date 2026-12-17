import { useNavigate } from 'react-router-dom';
import AddToCartPill from './AddToCartPill';
import { formatCurrency, onImageError } from '../../utils/formatCurrency';

export default function ProductOfferCard({ variant }) {
  const navigate = useNavigate();

  const openDetail = () => {
    navigate(`/producto/${variant.productId}`);
  };

  return (
    <article
      className="product-modern-card clickable-card"
      role="button"
      tabIndex={0}
      onClick={openDetail}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDetail();
        }
      }}
    >
      <div className="product-card-img-stage">
        <span className="offer-corner-badge">OFERTA</span>
        <img
          src={variant.image}
          loading="lazy"
          decoding="async"
          onError={onImageError}
          alt={variant.productName}
        />
      </div>

      <div className="p-3 d-flex flex-column justify-content-between flex-grow-1">
        <div>
          <h6 className="fw-bold fs-5 mb-1 text-dark">{variant.productName}</h6>
          <p className="text-muted fst-italic small mb-2">{variant.size}</p>
        </div>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
          <div>
            <div className="fw-bold fs-5 text-dark">{formatCurrency(variant.offerPrice)}</div>
            <small className="text-muted text-decoration-line-through">
              {formatCurrency(variant.price)}
            </small>
          </div>

          <AddToCartPill variantId={variant.variantId} maxStock={variant.stock} />
        </div>
      </div>
    </article>
  );
}
