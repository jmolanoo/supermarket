import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { forgotPasswordRequest } from '../../api/auth';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Recuperar contraseña | Supermarket';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const normalized = email.trim().toLowerCase();
      const { data } = await forgotPasswordRequest(normalized);
      navigate(`/autenticacion/verify-code?email=${encodeURIComponent(normalized)}`, {
        state: { message: data.message },
      });
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo procesar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-5 d-flex align-items-center justify-content-center px-3">
      <div className="bg-secondary rounded-4 p-4 shadow" style={{ width: '100%', maxWidth: '400px' }}>
        <h2 className="text-center fw-bold mb-4">¿Olvidaste tu contraseña?</h2>

        {error && <div className="alert alert-danger rounded-4">{error}</div>}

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
          <button type="submit" disabled={submitting} className="btn btn-primary w-100 rounded-4">
            {submitting ? 'Enviando...' : 'Enviar código'}
          </button>
        </form>

        <p className="text-center mt-3 mb-0">
          Volver a{' '}
          <Link
            to="/autenticacion/iniciar-sesion"
            className="fw-bold text-decoration-none"
            style={{ color: 'var(--brand-forest)' }}
          >
            Iniciar sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
