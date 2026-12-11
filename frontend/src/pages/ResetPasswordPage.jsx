import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { apiFetch } from '../api/client.js';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const data = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setMessage(data.message);
    } catch (err) {
      setError(err.message || 'Unable to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border border-slate-300 dark:border-slate-700 p-6 sm:p-8 space-y-5">
        <div className="space-y-1 border-l-4 border-[#FFC629] pl-3">
          <h1 className="text-2xl font-extrabold text-[#14213D] dark:text-white">Choose a new password</h1>
        </div>
        {!token && (
          <div
            role="alert"
            className="p-3 rounded-[4px] bg-[#FFFBEB] dark:bg-amber-950/60 border border-[#FFC629] text-sm"
          >
            Missing reset token. Please use the link from your email.
          </div>
        )}
        {message && (
          <div className="p-3 rounded-[4px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400 text-sm">
            {message}{' '}
            <Link to="/login" className="font-bold underline">
              Sign in
            </Link>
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
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-password" className="block text-sm font-bold mb-1.5">
              New password (min. 8 characters)
            </label>
            <input
              id="reset-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#1D5FBF]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !token}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] disabled:opacity-60 text-[#14213D] border border-[#14213D] font-bold text-sm"
          >
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            {submitting ? 'Updating...' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  );
}
