import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Moon, PlaneTakeoff, ShieldAlert, Sun, X } from 'lucide-react';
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
    <header className="sticky top-0 z-40 border-b-2 border-[#14213D] dark:border-slate-700 bg-white dark:bg-[#111827]">
      <nav
        aria-label="Primary navigation"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4"
      >
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[#14213D] dark:text-white font-extrabold text-lg tracking-tight uppercase shrink-0"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D]">
            <PlaneTakeoff className="w-4 h-4" aria-hidden="true" />
          </span>
          <span>SafeWay</span>
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#14213D] dark:text-slate-200">
          <a href="/#trip-timeline" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
            Trip timeline
          </a>
          <a href="/#risk-sources" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
            Risk sources
          </a>
          {user && (
            <Link to="/dashboard" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
              Dashboard
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/admin" className="inline-flex items-center gap-1 text-[#1D5FBF] dark:text-amber-400">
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
            className="p-2 rounded-[4px] border border-slate-300 dark:border-slate-700 text-[#14213D] dark:text-slate-200 hover:bg-[#EDF2F5] dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {!user ? (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-[4px] text-sm font-semibold text-[#14213D] dark:text-slate-200 border border-transparent hover:border-slate-300 dark:hover:border-slate-600 hover:bg-[#EDF2F5] dark:hover:bg-slate-800 transition-all duration-150"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-[4px] text-sm font-bold bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] hover:-translate-y-[1px] motion-reduce:hover:translate-y-0 transition-all duration-150"
              >
                Get started
              </Link>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <span className="text-xs px-2.5 py-1 rounded-[4px] border border-slate-300 dark:border-slate-700 bg-[#EDF2F5] dark:bg-slate-800 text-[#14213D] dark:text-slate-200 font-semibold">
                {user.name} · {user.role}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-sm font-semibold border border-slate-300 dark:border-slate-700 hover:bg-[#EDF2F5] dark:hover:bg-slate-800 transition-colors"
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
            className="md:hidden p-2 rounded-[4px] border border-slate-300 dark:border-slate-700 text-[#14213D] dark:text-slate-200"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-4 space-y-3">
          <a
            href="/#trip-timeline"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-sm font-semibold text-[#14213D] dark:text-slate-200"
          >
            Trip timeline
          </a>
          <a
            href="/#risk-sources"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-sm font-semibold text-[#14213D] dark:text-slate-200"
          >
            Risk sources
          </a>
          {!user ? (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="w-full text-center px-4 py-2 rounded-[4px] border border-slate-300 dark:border-slate-700 text-sm font-semibold"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="w-full text-center px-4 py-2 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] text-sm font-bold"
              >
                Get started
              </Link>
            </div>
          ) : (
            <div className="pt-2 space-y-2">
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-sm font-semibold text-[#1D5FBF] dark:text-blue-400"
              >
                Dashboard ({user.role})
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left py-1.5 text-sm font-semibold text-rose-700 dark:text-rose-400"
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
