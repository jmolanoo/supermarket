import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getWompiTransactionStatusRequest } from '../../api/cart';
import { formatCurrency } from '../../utils/formatCurrency';

export default function WompiResultPage() {
  const [searchParams] = useSearchParams();
  const txId = searchParams.get('id') || '';

  const [loading, setLoading] = useState(Boolean(txId));
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Resultado del Pago Wompi | Supermarket';
    if (!txId) {
      setError('No se recibió un identificador de transacción de Wompi.');
      return;
    }

    let active = true;
    setLoading(true);
    getWompiTransactionStatusRequest(txId)
      .then(({ data }) => {
        if (active) setResult(data);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error || 'No se pudo consultar el estado del pago en Wompi.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [txId]);

  const approved = result?.paymentStatus === 'APPROVED';

  return (
    <div className="container my-5" style={{ maxWidth: '640px' }}>
      <div className="bg-secondary rounded-5 p-4 p-md-5 text-center shadow-sm">
        {loading ? (
          <div className="py-4">
            <div className="spinner-border text-primary mb-3" role="status" />
            <h5 className="fw-bold mb-1">Verificando transacción con Wompi...</h5>
            <p className="text-muted small mb-0">Transacción: {txId}</p>
          </div>
        ) : error ? (
          <div>
            <span className="badge rounded-pill bg-danger mb-3 px-3 py-2">Error de verificación</span>
            <h3 className="fw-bold mb-2">No pudimos validar el pago</h3>
            <p className="text-muted mb-4">{error}</p>
            <Link to="/carrito" className="btn btn-primary rounded-pill px-4">
              Volver al carrito
            </Link>
          </div>
        ) : (
          <div>
            <span
              className={`badge rounded-pill mb-3 px-3 py-2 ${
                approved ? 'bg-success text-white' : 'bg-warning text-dark'
              }`}
            >
              Estado Wompi: {result?.paymentStatus}
            </span>

            <h2 className="fw-bolder mb-2">
              {approved ? '¡Pago aprobado exitosamente!' : 'Estado de tu pago registrado'}
            </h2>
            <p className="text-muted mb-4">
              {approved
                ? 'Tu pedido ha sido confirmado automáticamente.'
                : 'Si tu pago fue rechazado o anulado, el stock fue liberado automáticamente.'}
            </p>

            <div className="bg-white rounded-4 p-4 text-start mb-4 border">
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Pedido #</span>
                <strong>{result?.orderId}</strong>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Referencia Wompi</span>
                <strong className="font-monospace small">{result?.reference}</strong>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">ID Transacción</span>
                <strong className="font-monospace small">{result?.transactionId}</strong>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Método</span>
                <strong>{result?.paymentMethod}</strong>
              </div>
              <div className="d-flex justify-content-between py-2">
                <span className="text-muted">Total pagado</span>
                <strong className="fs-5 text-dark">{formatCurrency(result?.total || 0)}</strong>
              </div>
            </div>

            <Link to="/inicio" className="btn btn-primary rounded-pill px-4 fw-bold">
              Seguir comprando
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
