import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { verifyCodeRequest } from '../../api/auth';

export default function VerifyCodePage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const email = searchParams.get('email') || '';
  const initialMessage = location.state?.message || '';
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Verificar código | Supermarket';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await verifyCodeRequest(email, code);
      navigate('/autenticacion/reset-password', { state: { email } });
    } catch (err) {
      setError(err.response?.data?.error || 'Código inválido o expirado.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-5 d-flex align-items-center justify-content-center px-3">
      <div className="bg-secondary rounded-4 p-4 shadow" style={{ width: '100%', maxWidth: '400px' }}>
        <h2 className="text-center fw-bold mb-4">Verifica tu código</h2>

        {initialMessage && <div className="alert alert-success rounded-4">{initialMessage}</div>}
        {error && <div className="alert alert-danger rounded-4">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="code" className="form-label fw-bold">Código de verificación</label>
            <input
              type="text"
              className="form-control rounded-4"
              id="code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="000000"
              required
            />
          </div>
          <button type="submit" disabled={submitting} className="btn btn-primary w-100 rounded-4">
            {submitting ? 'Verificando...' : 'Verificar'}
          </button>
        </form>
      </div>
    </div>
  );
}
