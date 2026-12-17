import { useNavigate } from 'react-router-dom';
import AddToCartPill from './AddToCartPill';
import { formatCurrency, onImageError } from '../../utils/formatCurrency';

export default function ProductCard({ product }) {
  const navigate = useNavigate();

  const openDetail = () => {
    navigate(`/producto/${product.id}`);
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
        {product.badge === 'MÁS VENDIDO' ? (
          <span className="bestseller-corner-badge">
            <i className="bi bi-fire me-1" />MÁS VENDIDO
          </span>
        ) : (
          product.offerPrice !== null &&
          product.offerPrice !== undefined && (
            <span className="offer-corner-badge">OFERTA</span>
          )
        )}
        {product.badge === 'MÁS VENDIDO' &&
          product.offerPrice !== null &&
          product.offerPrice !== undefined && (
            <span
              className="offer-corner-badge"
              style={{ left: 'auto', right: '10px' }}
            >
              OFERTA
            </span>
          )}
        <img
          src={product.image}
          loading="lazy"
          decoding="async"
          onError={onImageError}
          alt={product.name}
        />
      </div>

      <div className="p-3 d-flex flex-column justify-content-between flex-grow-1">
        <div>
          <small className="text-muted fw-semibold">{product.categoryName}</small>
          <h6 className="fw-bold fs-5 mb-1 mt-1 text-dark">{product.name}</h6>
          <p className="text-muted fst-italic small mb-2">{product.defaultSize}</p>
        </div>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
          <div>
            {product.offerPrice !== null && product.offerPrice !== undefined ? (
              <div>
                <div className="fw-bold fs-5 text-dark">
                  {formatCurrency(product.offerPrice)}
                </div>
                <small className="text-muted text-decoration-line-through">
                  {formatCurrency(product.price)}
                </small>
              </div>
            ) : (
              <div className="fw-bold fs-5 text-dark">
                {formatCurrency(product.price)}
              </div>
            )}
          </div>

          <AddToCartPill
            variantId={product.defaultVariantId}
            maxStock={product.defaultVariantStock}
          />
        </div>
      </div>
    </article>
  );
}
