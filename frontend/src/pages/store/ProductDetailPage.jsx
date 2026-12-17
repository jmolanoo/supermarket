import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getProductDetailRequest } from '../../api/catalog';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import ProductCard from '../../components/common/ProductCard';
import Modal from '../../components/common/Modal';
import { formatCurrency, onImageError } from '../../utils/formatCurrency';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [addedModalName, setAddedModalName] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage('');

    getProductDetailRequest(id)
      .then(({ data }) => {
        if (!active) return;
        setProduct(data);
        const firstVariant = data.variants?.[0] || null;
        setSelectedVariant(firstVariant);
        setQuantity(firstVariant && firstVariant.stock > 0 ? 1 : 0);
        document.title = data.name ? `${data.name} | Supermarket` : 'Supermarket';
      })
      .catch(() => {
        if (active) navigate('/inicio', { replace: true });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, navigate]);

  const handleSelectVariant = (variant) => {
    setSelectedVariant(variant);
    setQuantity(variant.stock > 0 ? 1 : 0);
    setErrorMessage('');
  };

  const handleDecrease = () => {
    if (!selectedVariant || selectedVariant.stock <= 0) return;
    setQuantity((q) => (q > 1 ? q - 1 : 1));
  };

  const handleIncrease = () => {
    if (!selectedVariant || selectedVariant.stock <= 0) return;
    setQuantity((q) => (q < selectedVariant.stock ? q + 1 : q));
  };

  const handleAddToCart = async () => {
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    if (!selectedVariant) return;

    setErrorMessage('');
    try {
      const res = await addToCart(selectedVariant.id, quantity);
      setAddedModalName(res.productName || product.name);
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo agregar al carrito.');
    }
  };

  const handleBuyNow = async () => {
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    if (!selectedVariant) return;

    setErrorMessage('');
    try {
      await addToCart(selectedVariant.id, quantity);
      navigate('/carrito');
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo procesar la compra.');
    }
  };

  if (loading || !product || !selectedVariant) {
    return (
      <div className="container my-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  const outOfStock = (selectedVariant.stock || 0) <= 0;

  return (
    <main>
      <div className="container my-4">
        <div className="bg-secondary rounded-5 p-4">
          {errorMessage && (
            <div className="alert alert-danger rounded-4 mb-3">{errorMessage}</div>
          )}

          <div className="row g-4">
            <div className="col-lg-8 text-center">
              <div className="bg-white rounded-5 p-4 h-100 d-flex align-items-center justify-content-center">
                <img
                  src={product.image}
                  alt={product.name}
                  onError={onImageError}
                  className="img-fluid rounded-5"
                  style={{ maxHeight: '500px', objectFit: 'contain' }}
                />
              </div>
            </div>

            <div className="col-lg-4">
              <div className="bg-white rounded-5 p-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <h2 className="fw-bold mb-3 text-dark">{product.name}</h2>

                  <div className="d-flex align-items-center gap-3 mb-3">
                    <span className="badge rounded-pill bg-primary">{product.categoryName}</span>
                    <small className="text-muted">
                      Und. Restantes: <span>{selectedVariant.stock}</span>
                    </small>
                  </div>

                  <h6 className="fw-bold text-dark">Tamaños:</h6>
                  <div className="my-3 d-flex flex-wrap gap-2">
                    {product.variants.map((variant) => (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => handleSelectVariant(variant)}
                        className={`btn px-3 py-2 rounded-pill fw-semibold ${
                          selectedVariant.id === variant.id
                            ? 'btn-primary'
                            : 'btn-light border'
                        }`}
                      >
                        {variant.size}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="d-flex flex-column gap-3">
                  <div>
                    {selectedVariant.offerPrice !== null && selectedVariant.offerPrice !== undefined ? (
                      <h4 className="mb-4 text-dark">
                        <span className="text-danger fw-bold fs-5">
                          {formatCurrency(selectedVariant.offerPrice)}
                        </span>
                        <span className="text-muted text-decoration-line-through ms-2">
                          {formatCurrency(selectedVariant.price)}
                        </span>
                      </h4>
                    ) : (
                      <h4 className="mb-4 text-dark">
                        <span className="fw-bold fs-5">{formatCurrency(selectedVariant.price)}</span>
                      </h4>
                    )}
                  </div>

                  <div className="input-group mb-3 w-75 mx-auto">
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      disabled={outOfStock}
                      onClick={handleDecrease}
                    >
                      -
                    </button>
                    <input
                      type="text"
                      className="form-control text-center"
                      value={quantity}
                      readOnly
                    />
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      disabled={outOfStock}
                      onClick={handleIncrease}
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={handleAddToCart}
                    className="btn btn-primary rounded-4 py-2 w-100"
                  >
                    Añadir al carrito
                  </button>

                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={handleBuyNow}
                    className="btn btn-primary rounded-4 py-2 w-100"
                  >
                    Comprar ahora
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {product.relatedProducts?.length > 0 && (
        <div className="container my-5">
          <h3 className="fw-bolder fs-2 text-dark mb-4">Productos similares</h3>
          <div className="row g-4">
            {product.relatedProducts.map((rec) => (
              <div className="col-12 col-sm-6 col-lg-4" key={rec.id}>
                <ProductCard product={rec} />
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={loginModalOpen} onClose={() => setLoginModalOpen(false)} title="Inicia sesión">
        <div className="text-center">
          <p>Debes iniciar sesión para agregar productos al carrito o realizar compras.</p>
          <Link
            to="/autenticacion/iniciar-sesion"
            className="btn btn-primary rounded-4 px-4"
            onClick={() => setLoginModalOpen(false)}
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </Modal>

      <Modal
        open={Boolean(addedModalName)}
        onClose={() => setAddedModalName('')}
        title="Producto agregado"
      >
        <div className="text-center">
          <i className="bi bi-check-circle-fill text-success fs-1 mb-3 d-block" />
          <p>El producto {addedModalName} se añadió correctamente al carrito.</p>
          <div className="mt-3 d-flex justify-content-center gap-3">
            <Link
              to="/carrito"
              className="btn btn-primary rounded-4 px-4"
              onClick={() => setAddedModalName('')}
            >
              Ver carrito
            </Link>
            <button
              type="button"
              className="btn btn-light rounded-4 px-4"
              onClick={() => setAddedModalName('')}
            >
              Seguir comprando
            </button>
          </div>
        </div>
      </Modal>
    </main>
  );
}
