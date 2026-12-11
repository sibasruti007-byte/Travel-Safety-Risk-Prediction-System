import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, LogIn } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [dbStatus, setDbStatus] = useState('checking');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch('/api/health')
      .then((data) => {
        if (active) setDbStatus(data.database || 'connected');
      })
      .catch(() => {
        if (active) setDbStatus('error');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-2xl bg-white dark:bg-[#0E1C33] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">Sign in to SafeWay</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Access your saved travel plans, alerts, and safety dashboards.
          </p>
        </div>

        {(dbStatus === 'unconfigured' || dbStatus === 'error') && (
          <div
            role="status"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-xs sm:text-sm text-amber-950 dark:text-amber-100"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">PostgreSQL database not connected yet</p>
              <p>
                Add <code className="font-mono">DATABASE_URL</code> (from Neon) in{' '}
                <code className="font-mono">backend/.env</code>, then run{' '}
                <code className="font-mono">prisma db push</code> and <code className="font-mono">seed</code> to
                enable sign-in and demo accounts.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium mb-1.5">
              Email address
            </label>
            <input
              id="login-email"
              name="safeway-login-email"
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A1628] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              name="safeway-login-password"
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A1628] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Seeded Demo Accounts (after DB seed)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('traveler@demo.safeway.dev', 'DemoTraveler123!')}
              className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
            >
              Demo Traveler
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@demo.safeway.dev', 'DemoAdmin123!')}
              className="px-3 py-2 rounded-lg text-xs font-medium border border-amber-300 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-left"
            >
              Demo Admin
            </button>
          </div>
        </div>

        <p className="text-sm text-center text-slate-600 dark:text-slate-300">
          New to SafeWay?{' '}
          <Link to="/register" className="font-semibold text-teal-700 dark:text-teal-400 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
