import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, UserPlus } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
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
      await register({ name, email, password });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border-2 border-[#14213D] dark:border-slate-600 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <span className="w-12 h-12 rounded-full bg-[#4A5568] dark:bg-slate-600 text-white font-extrabold text-xl inline-flex items-center justify-center border-2 border-[#14213D] dark:border-slate-400">
            S
          </span>
          <h1 className="text-2xl font-extrabold text-[#14213D] dark:text-white">Create your SafeWay Account</h1>
          <p className="text-sm text-[#4A5568] dark:text-slate-300">
            Track destinations, plan trips, and receive verified travel risk alerts.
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
                <code className="font-mono">backend/.env</code>, and run{' '}
                <code className="font-mono">npm.cmd --prefix backend run prisma:push</code> to enable registration.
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
            <label htmlFor="register-name" className="block text-sm font-bold mb-1.5">
              Full name
            </label>
            <input
              id="register-name"
              name="safeway-register-name"
              type="text"
              required
              minLength={2}
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-[#14213D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D5FBF]"
              placeholder="Alex Rivera"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="block text-sm font-bold mb-1.5">
              Email address
            </label>
            <input
              id="register-email"
              name="safeway-register-email"
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-[#14213D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D5FBF]"
              placeholder="alex@example.com"
            />
          </div>

          <div>
            <label htmlFor="register-password" className="block text-sm font-bold mb-1.5">
              Password (min. 8 characters)
            </label>
            <input
              id="register-password"
              name="safeway-register-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-[#14213D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D5FBF]"
              placeholder="At least 8 characters"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] disabled:opacity-60 text-[#14213D] border border-[#14213D] font-bold text-sm transition-colors"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-sm text-center text-[#4A5568] dark:text-slate-300">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#1D5FBF] dark:text-blue-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
