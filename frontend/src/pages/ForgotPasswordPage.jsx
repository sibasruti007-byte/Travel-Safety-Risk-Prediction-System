import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { apiFetch } from '../api/client.js';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const data = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(data.message);
    } catch (err) {
      setError(err.message || 'Unable to process request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border border-slate-300 dark:border-slate-700 p-6 sm:p-8 space-y-5">
        <div className="space-y-1 border-l-4 border-[#FFC629] pl-3">
          <h1 className="text-2xl font-extrabold text-[#14213D] dark:text-white">Reset your password</h1>
          <p className="text-sm text-[#4A5568] dark:text-slate-300">
            Enter your email and we will send a time-limited reset link.
          </p>
        </div>

        {message && (
          <div className="p-3 rounded-[4px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400 text-sm text-emerald-900 dark:text-emerald-200">
            {message}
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
            <label htmlFor="forgot-email" className="block text-sm font-bold mb-1.5">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#1D5FBF]"
              placeholder="you@example.com"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] font-bold text-sm"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            {submitting ? 'Sending...' : 'Send reset link'}
          </button>
        </form>

        <p className="text-sm text-center">
          <Link to="/login" className="text-[#1D5FBF] dark:text-blue-400 font-bold hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
