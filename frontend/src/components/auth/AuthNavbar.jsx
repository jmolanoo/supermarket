import { Link } from 'react-router-dom';

export default function AuthNavbar() {
  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-primary supermarket-navbar shadow-sm py-2">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/inicio">
          <img src="/images/logo.png" alt="Supermarket" height="42" className="brand-logo-img" />
          <span className="brand-wordmark ms-2">Supermarket</span>
        </Link>
      </div>
    </nav>
  );
}
