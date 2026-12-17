import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';

export default function LoginPage() {
  const { login } = useAuth();
  const { refreshCartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const flashSuccess = location.state?.message || '';

  useEffect(() => {
    document.title = 'Iniciar Sesión | Supermarket';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login({ email, password, rememberMe });
      await refreshCartCount();
      if (loggedUser?.role === 'ROLE_ADMINISTRATOR') {
        navigate('/admin/inicio', { replace: true });
      } else {
        navigate('/inicio', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Usuario o contraseña incorrectos.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-5 d-flex align-items-center justify-content-center px-3">
      <div className="bg-secondary rounded-4 p-4 shadow" style={{ width: '100%', maxWidth: '420px' }}>
        <h2 className="text-center fw-bold mb-4">¡Bienvenido de nuevo!</h2>

        {error && <div className="alert alert-danger rounded-4">{error}</div>}
        {flashSuccess && <div className="alert alert-success rounded-4">{flashSuccess}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="email" className="form-label fw-bold">Correo electrónico</label>
            <input
              type="email"
              className="form-control rounded-4"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ingresa tu correo electrónico"
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="password" className="form-label fw-bold">Contraseña</label>
            <input
              type="password"
              className="form-control rounded-4"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña"
              required
            />
          </div>

          <div className="d-flex justify-content-between align-items-center mb-3">
            <div className="form-check">
              <input
                className="form-check-input"
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <label className="form-check-label" htmlFor="remember">Recordarme</label>
            </div>
            <Link
              to="/autenticacion/forgot-password"
              className="text-decoration-none fw-bold"
              style={{ color: 'var(--brand-forest)' }}
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary w-100 rounded-4">
            {submitting ? 'Ingresando...' : 'Iniciar sesión'}
          </button>

          <GoogleAuthButton mode="login" onError={setError} />

          <p className="text-center mt-3 mb-0">
            ¿No tienes cuenta?{' '}
            <Link
              to="/autenticacion/registrarse"
              className="fw-bold text-decoration-none"
              style={{ color: 'var(--brand-forest)' }}
            >
              ¡Regístrate!
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
