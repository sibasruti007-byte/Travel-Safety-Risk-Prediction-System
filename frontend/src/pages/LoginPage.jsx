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
      <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border-2 border-[#14213D] dark:border-slate-600 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <span className="w-12 h-12 rounded-full bg-[#4A5568] dark:bg-slate-600 text-white font-extrabold text-xl inline-flex items-center justify-center border-2 border-[#14213D] dark:border-slate-400">
            S
          </span>
          <h1 className="text-2xl font-extrabold text-[#14213D] dark:text-white">Sign in</h1>
          <p className="text-sm text-[#4A5568] dark:text-slate-300">
            Use your SafeWay Account to access travel plans and alerts
          </p>
        </div>

        {(dbStatus === 'unconfigured' || dbStatus === 'error') && (
          <div
            role="status"
            className="flex items-start gap-2.5 p-3.5 rounded-[4px] bg-[#FFFBEB] dark:bg-amber-950/50 border border-[#FFC629] text-xs sm:text-sm text-[#14213D] dark:text-amber-100"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-bold">MongoDB database not connected yet</p>
              <p>
                Create a free cluster on{' '}
                <a
                  href="https://cloud.mongodb.com"
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-bold text-[#1D5FBF] dark:text-blue-300"
                >
                  MongoDB Atlas
                </a>
                , paste its <code className="font-mono">DATABASE_URL</code> into{' '}
                <code className="font-mono">backend/.env</code>, then run{' '}
                <code className="font-mono">npm.cmd --prefix backend run prisma:push</code> and{' '}
                <code className="font-mono">npm.cmd --prefix backend run seed</code>.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3 rounded-[4px] bg-rose-50 dark:bg-rose-950/60 border border-rose-400 text-sm text-rose-900 dark:text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-bold mb-1.5 text-[#14213D] dark:text-slate-100">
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
              className="w-full px-3.5 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-[#14213D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D5FBF]"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-sm font-bold text-[#14213D] dark:text-slate-100">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-semibold text-[#1D5FBF] dark:text-blue-400 hover:underline">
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
              className="w-full px-3.5 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-[#14213D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D5FBF]"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] disabled:opacity-60 text-[#14213D] border border-[#14213D] font-bold text-sm transition-colors"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
            Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('traveler@demo.safeway.dev', 'DemoTraveler123!')}
              className="px-3 py-2 rounded-[4px] text-xs font-semibold border border-slate-300 dark:border-slate-600 hover:bg-[#EDF2F5] dark:hover:bg-slate-800 text-left"
            >
              Demo Traveler
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@demo.safeway.dev', 'DemoAdmin123!')}
              className="px-3 py-2 rounded-[4px] text-xs font-semibold border border-slate-300 dark:border-slate-600 hover:bg-[#EDF2F5] dark:hover:bg-slate-800 text-left"
            >
              Demo Admin
            </button>
          </div>
        </div>

        <p className="text-sm text-center text-[#4A5568] dark:text-slate-300">
          New to SafeWay?{' '}
          <Link to="/register" className="font-bold text-[#1D5FBF] dark:text-blue-400 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
