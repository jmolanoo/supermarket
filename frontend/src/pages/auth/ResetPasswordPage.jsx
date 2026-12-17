import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { resetPasswordRequest } from '../../api/auth';
import PasswordChecklist, { evaluatePasswordRules } from '../../components/auth/PasswordChecklist';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Nueva contraseña | Supermarket';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const { allPassed } = evaluatePasswordRules(password, '', email);
    if (!allPassed) {
      setError('La contraseña debe cumplir todos los requisitos de seguridad.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await resetPasswordRequest(password, confirmPassword);
      navigate('/autenticacion/iniciar-sesion', {
        state: { message: data.message },
      });
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo actualizar la contraseña.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-5 d-flex align-items-center justify-content-center px-3 pb-5">
      <div className="bg-secondary rounded-4 p-4 shadow" style={{ width: '100%', maxWidth: '450px' }}>
        <h2 className="text-center fw-bold mb-4">Crea tu nueva contraseña</h2>

        {error && <div className="alert alert-danger rounded-4">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="password" className="form-label fw-bold">Contraseña</label>
            <input
              type="password"
              className="form-control rounded-4"
              id="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mín. 8 caracteres, mayúscula, número y símbolo"
              required
            />
          </div>

          <PasswordChecklist password={password} email={email} />

          <div className="mb-3">
            <label htmlFor="confirmPassword" className="form-label fw-bold">Confirmar contraseña</label>
            <input
              type="password"
              className="form-control rounded-4"
              id="confirmPassword"
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repite tu contraseña"
              required
            />
          </div>
          <button type="submit" disabled={submitting} className="btn btn-primary w-100 rounded-4">
            {submitting ? 'Actualizando...' : 'Actualizar contraseña'}
          </button>
        </form>
      </div>
    </div>
  );
}
