import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Logo from '../components/Logo';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    // Check for error parameter from URL (e.g., from magic link redirects)
    const errorParam = searchParams.get('error');
    if (errorParam) {
      setError(errorParam);
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const response = await fetch('/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ email }),
      });

      if (response.ok) {
        const data = await response.json();
        setSuccess(true);
        // Check after a moment if user was logged in automatically
        setTimeout(() => {
          checkAuthStatus();
        }, 2000);
      } else {
        const data = await response.json().catch(() => ({ error: 'Unbekannter Fehler' }));
        setError(data.error || 'Fehler beim Versenden des Magic-Links. Bitte versuchen Sie es erneut.');
      }
    } catch (err) {
      setError('Fehler beim Versenden des Magic-Links. Bitte versuchen Sie es erneut.');
    } finally {
      setLoading(false);
    }
  };

  const checkAuthStatus = async () => {
    try {
      const response = await fetch('/api/auth/check', {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        if (data.user) {
          onLogin(data.user);
          navigate('/dashboard');
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
          <div className="text-center">
            <div className="flex flex-col items-center mb-6 space-y-3">
              <Logo imageClassName="h-16" showText={false} />
              <div className="leading-tight text-slate-900">
                <span className="block text-xl font-semibold tracking-tight">
                  Zwangsversteigerungen
                </span>
                <span className="block text-sm font-medium text-slate-500">
                  Rhein&nbsp;Neckar
                </span>
              </div>
            </div>
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
              <svg
                className="h-6 w-6 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Magic-Link versendet!
            </h2>
            <p className="text-gray-600 mb-4">
              Wir haben Ihnen einen Magic-Link an <strong>{email}</strong> gesendet.
            </p>
            <p className="text-sm text-gray-500">
              Bitte prüfen Sie Ihr E-Mail-Postfach und klicken Sie auf den Link, um sich anzumelden.
            </p>
            <p className="text-sm text-gray-500 mt-2">
              <strong>Der Link ist 24 Stunden gültig.</strong>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <div className="flex flex-col items-center mb-6 space-y-3">
            <Logo imageClassName="h-16" showText={false} />
            <div className="leading-tight text-slate-900">
              <span className="block text-xl font-semibold tracking-tight">
                Zwangsversteigerungen
              </span>
              <span className="block text-sm font-medium text-slate-500">
                Rhein&nbsp;Neckar
              </span>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Anmelden oder Registrieren
          </h1>
          <p className="text-gray-600">
            Geben Sie Ihre E-Mail-Adresse ein, um einen Magic-Link zu erhalten
          </p>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              E-Mail-Adresse
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="ihre@email.de"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Wird gesendet...' : 'Magic-Link anfordern'}
          </button>
        </form>

        <div className="mt-6 p-4 bg-primary-50 rounded-lg border border-primary-100">
          <p className="text-sm text-gray-700">
            <strong className="block mb-1">So funktioniert's:</strong>
            Geben Sie einfach Ihre E-Mail-Adresse ein. Sie erhalten einen Magic-Link per E-Mail.
            Falls Sie bereits registriert sind, melden Sie sich damit an. Falls nicht, wird automatisch ein neues Konto erstellt.
          </p>
        </div>
      </div>
    </div>
  );
}

