export default function Footer() {
  return (
    <footer className="supermarket-footer mt-5">
      <div className="container py-5">
        <div className="row g-4 align-items-center">
          <div className="col-md-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <img src="/images/logo.png" alt="Supermarket" height="46" className="brand-logo-img" />
              <span className="brand-wordmark brand-wordmark--light fs-4">Supermarket</span>
            </div>
            <p className="small opacity-75 mb-0">
              Tu mercado de confianza con frescura diaria, precios claros y entrega ágil.
            </p>
          </div>
          <div className="col-md-4">
            <h5 className="fw-bold mb-3" style={{ color: 'var(--bs-primary)' }}>Contáctanos</h5>
            <p className="mb-2"><i className="bi bi-telephone me-2" /> +57 310 123 4567</p>
            <p className="mb-0"><i className="bi bi-envelope me-2" /> contacto@supermarket.com</p>
          </div>
          <div className="col-md-4">
            <h5 className="fw-bold mb-3" style={{ color: 'var(--bs-primary)' }}>Encuéntranos</h5>
            <p className="mb-2"><i className="bi bi-geo-alt me-2" /> Calle 12 #34-56, Neiva, Huila</p>
            <p className="mb-0"><i className="bi bi-clock me-2" /> Lun - Vie: 8:00 AM - 8:00 PM</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
