import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerRequest } from '../../api/auth';
import PasswordChecklist, { evaluatePasswordRules } from '../../components/auth/PasswordChecklist';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Registro | Supermarket';
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const { allPassed } = evaluatePasswordRules(form.password, form.name, form.email);
    if (!allPassed) {
      setErrorMessage('Tu contraseña aún no cumple todos los requisitos de seguridad.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await registerRequest(form);
      const targetEmail = data.email || form.email.trim().toLowerCase();
      navigate(`/autenticacion/verificar-registro?email=${encodeURIComponent(targetEmail)}`, {
        state: { message: data.message, email: targetEmail },
      });
    } catch (err) {
      setErrorMessage(err.response?.data?.error || 'No se pudo iniciar el registro.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-5 d-flex align-items-center justify-content-center px-3 pb-5">
      <div className="bg-secondary rounded-4 p-4 shadow" style={{ width: '100%', maxWidth: '470px' }}>
        <h2 className="text-center fw-bold mb-2">¡Crea tu cuenta!</h2>
        <p className="text-center text-muted small mb-4">
          Validaremos tu usuario, correo y seguridad antes de enviarte el código de verificación.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="name" className="form-label fw-bold">Nombre de usuario</label>
            <input
              type="text"
              className="form-control rounded-4"
              id="name"
              name="name"
              minLength={3}
              value={form.name}
              onChange={handleChange}
              placeholder="Ej. jairo_molano"
              required
            />
          </div>
          <div className="mb-3">
            <label htmlFor="email" className="form-label fw-bold">Correo electrónico</label>
            <input
              type="email"
              className="form-control rounded-4"
              id="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="tu@correo.com"
              required
            />
          </div>
          <div className="mb-3">
            <label htmlFor="password" className="form-label fw-bold">Contraseña</label>
            <input
              type="password"
              className="form-control rounded-4"
              id="password"
              name="password"
              minLength={8}
              value={form.password}
              onChange={handleChange}
              placeholder="Mín. 8 caracteres, mayúscula, número y símbolo"
              required
            />
          </div>

          <PasswordChecklist
            password={form.password}
            username={form.name}
            email={form.email}
          />

          <div className="mb-3">
            <label htmlFor="confirmPassword" className="form-label fw-bold">Confirmar contraseña</label>
            <input
              type="password"
              className="form-control rounded-4"
              id="confirmPassword"
              name="confirmPassword"
              minLength={8}
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Repite tu contraseña"
              required
            />
          </div>

          {errorMessage && <div className="alert alert-danger rounded-4">{errorMessage}</div>}

          <button type="submit" disabled={submitting} className="btn btn-primary w-100 rounded-4 py-2">
            {submitting ? 'Enviando código...' : 'Continuar y verificar correo'}
          </button>
        </form>

        <GoogleAuthButton mode="register" onError={setErrorMessage} />

        <p className="text-center mt-3 mb-0">
          ¿Ya tienes cuenta?{' '}
          <Link
            to="/autenticacion/iniciar-sesion"
            className="fw-bold text-decoration-none"
            style={{ color: 'var(--brand-forest)' }}
          >
            ¡Inicia sesión!
          </Link>
        </p>
      </div>
    </div>
  );
}
