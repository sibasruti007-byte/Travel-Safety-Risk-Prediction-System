import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, LogOut, Menu, Moon, ShieldAlert, Sun, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0A1628]/90 backdrop-blur">
      <nav
        aria-label="Primary navigation"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4"
      >
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[#0A1628] dark:text-white font-heading font-bold text-lg tracking-tight shrink-0"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-teal-600 text-white shadow-sm">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </span>
          <span>SafeWay</span>
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700 dark:text-slate-200">
          <Link to="/#how-it-works" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors">
            How it works
          </Link>
          <Link to="/#features" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors">
            Features
          </Link>
          {user && (
            <Link to="/dashboard" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors">
              Dashboard
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/admin" className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              Admin
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {!user ? (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-colors"
              >
                Get started
              </Link>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium">
                {user.name} ({user.role})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Logout
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle mobile menu"
            aria-expanded={menuOpen}
            className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A1628] px-4 py-4 space-y-3">
          <Link
            to="/#how-it-works"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            How it works
          </Link>
          <Link
            to="/#features"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Features
          </Link>
          {!user ? (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="w-full text-center px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="w-full text-center px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold"
              >
                Get started
              </Link>
            </div>
          ) : (
            <div className="pt-2 space-y-2">
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-sm font-medium text-teal-700 dark:text-teal-400"
              >
                Dashboard ({user.role})
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left py-1.5 text-sm font-medium text-rose-600 dark:text-rose-400"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
