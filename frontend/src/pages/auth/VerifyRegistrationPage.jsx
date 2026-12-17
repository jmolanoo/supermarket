import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { resendRegistrationCodeRequest, verifyRegistrationRequest } from '../../api/auth';

export default function VerifyRegistrationPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const initialEmail = location.state?.email || searchParams.get('email') || '';
  const initialMessage = location.state?.message || '';

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [infoMessage, setInfoMessage] = useState(initialMessage);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    document.title = 'Verificar registro | Supermarket';
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSubmitting(true);
    try {
      const { data } = await verifyRegistrationRequest(email, code);
      navigate('/autenticacion/iniciar-sesion', {
        state: { message: data.message },
      });
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'Código inválido o expirado.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email || cooldown > 0) return;
    setErrorMessage('');
    setInfoMessage('');
    setResending(true);
    try {
      const { data } = await resendRegistrationCodeRequest(email);
      setInfoMessage(data.message);
      setCooldown(30);
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo reenviar el código.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mt-5 d-flex align-items-center justify-content-center px-3 pb-5">
      <div className="bg-secondary rounded-4 p-4 shadow" style={{ width: '100%', maxWidth: '450px' }}>
        <div className="text-center mb-3">
          <span className="category-icon-badge mb-2">
            <i className="bi bi-envelope-check-fill" />
          </span>
          <h2 className="fw-bold mb-1">Verifica tu correo</h2>
          <p className="text-muted small mb-0">
            Ingresa el código de 6 dígitos enviado a{' '}
            <strong className="text-dark">{email || 'tu correo electrónico'}</strong>
          </p>
        </div>

        {infoMessage && <div className="alert alert-success rounded-4">{infoMessage}</div>}
        {errorMessage && <div className="alert alert-danger rounded-4">{errorMessage}</div>}

        <form onSubmit={handleSubmit}>
          {!initialEmail && (
            <div className="mb-3">
              <label htmlFor="verifyEmail" className="form-label fw-bold">Correo electrónico</label>
              <input
                type="email"
                className="form-control rounded-4"
                id="verifyEmail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          )}

          <div className="mb-3">
            <label htmlFor="code" className="form-label fw-bold">Código de verificación</label>
            <input
              type="text"
              inputMode="numeric"
              className="form-control rounded-4 verify-code-input"
              id="code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting || code.length !== 6}
            className="btn btn-primary w-100 rounded-4 py-2"
          >
            {submitting ? 'Verificando...' : 'Verificar y crear cuenta'}
          </button>
        </form>

        <div className="d-flex align-items-center justify-content-between mt-3 pt-2 border-top">
          <button
            type="button"
            className="btn btn-link btn-sm text-decoration-none fw-bold p-0"
            style={{ color: 'var(--brand-forest)' }}
            disabled={resending || cooldown > 0 || !email}
            onClick={handleResend}
          >
            {cooldown > 0 ? `Reenviar en ${cooldown}s` : resending ? 'Reenviando...' : 'Reenviar código'}
          </button>

          <Link
            to="/autenticacion/registrarse"
            className="small text-muted text-decoration-none"
          >
            Cambiar datos de registro
          </Link>
        </div>
      </div>
    </div>
  );
}
