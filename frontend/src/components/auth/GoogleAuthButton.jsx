import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuthProvidersRequest } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

let gsiScriptPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') return Promise.reject();
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiScriptPromise) {
    gsiScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  return gsiScriptPromise;
}

export default function GoogleAuthButton({ mode = 'login', onError }) {
  const { loginWithGoogle } = useAuth();
  const { refreshCartCount } = useCart();
  const navigate = useNavigate();

  const btnContainerRef = useRef(null);
  const [providerConfig, setProviderConfig] = useState({ loaded: false, googleEnabled: false, googleClientId: '' });

  useEffect(() => {
    let active = true;
    getAuthProvidersRequest()
      .then(({ data }) => {
        if (!active) return;
        setProviderConfig({
          loaded: true,
          googleEnabled: Boolean(data.googleEnabled),
          googleClientId: data.googleClientId || '',
        });
      })
      .catch(() => {
        if (active) setProviderConfig({ loaded: true, googleEnabled: false, googleClientId: '' });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!providerConfig.googleEnabled || !providerConfig.googleClientId || !btnContainerRef.current) {
      return undefined;
    }

    let cancelled = false;
    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id || !btnContainerRef.current) return;
        btnContainerRef.current.innerHTML = '';
        window.google.accounts.id.initialize({
          client_id: providerConfig.googleClientId,
          callback: async (response) => {
            try {
              if (onError) onError('');
              const loggedUser = await loginWithGoogle(response.credential);
              await refreshCartCount();
              if (loggedUser?.role === 'ROLE_ADMINISTRATOR') {
                navigate('/admin/inicio', { replace: true });
              } else {
                navigate('/inicio', { replace: true });
              }
            } catch (err) {
              if (onError) {
                onError(err.response?.data?.error || 'No se pudo autenticar con Google.');
              }
            }
          },
        });

        window.google.accounts.id.renderButton(btnContainerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: mode === 'register' ? 'signup_with' : 'signin_with',
          locale: 'es',
          width: Math.min(360, btnContainerRef.current.offsetWidth || 340),
        });
      })
      .catch(() => {
        if (!cancelled && onError) {
          onError('No se pudo cargar el script oficial de Google Identity Services.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [providerConfig, mode, loginWithGoogle, refreshCartCount, navigate, onError]);

  if (!providerConfig.loaded) return null;

  return (
    <div className="mt-3">
      <div className="d-flex align-items-center gap-2 my-3">
        <hr className="flex-grow-1 m-0" />
        <small className="text-muted fw-semibold">o continúa con</small>
        <hr className="flex-grow-1 m-0" />
      </div>

      {providerConfig.googleEnabled && providerConfig.googleClientId ? (
        <div className="d-flex justify-content-center" ref={btnContainerRef} />
      ) : (
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="btn btn-light border w-100 rounded-pill d-flex align-items-center justify-content-center gap-2 fw-semibold py-2 opacity-50"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
            <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
            <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
            <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
          </svg>
          <span>{mode === 'register' ? 'Registrarse con Google' : 'Continuar con Google'}</span>
        </button>
      )}
    </div>
  );
}
