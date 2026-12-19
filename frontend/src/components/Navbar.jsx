import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  Compass,
  Flag,
  Globe2,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PlaneTakeoff,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

function NineDotsIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="3" cy="3" r="1.4" />
      <circle cx="8" cy="3" r="1.4" />
      <circle cx="13" cy="3" r="1.4" />
      <circle cx="3" cy="8" r="1.4" />
      <circle cx="8" cy="8" r="1.4" />
      <circle cx="13" cy="8" r="1.4" />
      <circle cx="3" cy="13" r="1.4" />
      <circle cx="8" cy="13" r="1.4" />
      <circle cx="13" cy="13" r="1.4" />
    </svg>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activePopover, setActivePopover] = useState(null); // 'apps' | 'account' | null
  const popoverRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setActivePopover(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setActivePopover(null);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    setActivePopover(null);
    setMenuOpen(false);
    navigate('/');
  };

  const avatarInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'S';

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

        <div className="hidden md:flex items-center gap-5 text-sm font-semibold text-[#14213D] dark:text-slate-200">
          <a href="/#trip-timeline" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
            Trip timeline
          </a>
          <a href="/#risk-sources" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
            Risk sources
          </a>
          <Link to="/search" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
            Search
          </Link>
          <Link to="/explore" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
            World
          </Link>
          <Link to="/safety" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
            Safety guide
          </Link>
          <Link to="/report" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
            Report
          </Link>
          {user && (
            <>
              <Link to="/trips" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
                Trips
              </Link>
              <Link to="/notifications" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
                Notifications
              </Link>
              <Link to="/dashboard" className="hover:text-[#1D5FBF] dark:hover:text-blue-400 transition-colors">
                Dashboard
              </Link>
            </>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/admin" className="inline-flex items-center gap-1 text-[#1D5FBF] dark:text-amber-400">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              Admin
            </Link>
          )}
        </div>

        <div ref={popoverRef} className="relative flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-[4px] border border-slate-300 dark:border-slate-700 text-[#14213D] dark:text-slate-200 hover:bg-[#EDF2F5] dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* 3x3 App Launcher Grid Button */}
          <button
            type="button"
            onClick={() => setActivePopover((prev) => (prev === 'apps' ? null : 'apps'))}
            aria-label="SafeWay quick tools"
            aria-expanded={activePopover === 'apps'}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#4A5568] dark:text-slate-200 hover:bg-[#EDF2F5] dark:hover:bg-slate-800 border border-transparent hover:border-slate-300 dark:hover:border-slate-600"
          >
            <NineDotsIcon />
          </button>

          {/* Circular Initial Account Avatar Button */}
          <button
            type="button"
            onClick={() => setActivePopover((prev) => (prev === 'account' ? null : 'account'))}
            aria-label={user ? `Account menu for ${user.name}` : 'Open login and account menu'}
            aria-expanded={activePopover === 'account'}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-[#4A5568] dark:bg-slate-600 hover:bg-[#14213D] dark:hover:bg-slate-500 text-white font-extrabold text-sm border-2 border-[#14213D] dark:border-slate-400"
          >
            {avatarInitial}
          </button>

          {/* 3x3 Quick Apps Popover */}
          {activePopover === 'apps' && (
            <div
              role="menu"
              aria-label="SafeWay tools launcher"
              className="absolute right-0 top-12 w-72 rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-3 z-50"
            >
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400 pb-2 mb-2 border-b border-slate-200 dark:border-slate-700">
                Quick Navigation
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
                <Link
                  to="/"
                  onClick={() => setActivePopover(null)}
                  className="p-2.5 rounded-[4px] hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex flex-col items-center gap-1.5"
                >
                  <PlaneTakeoff className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                  <span>Board</span>
                </Link>
                <Link
                  to="/search"
                  onClick={() => setActivePopover(null)}
                  className="p-2.5 rounded-[4px] hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex flex-col items-center gap-1.5"
                >
                  <Search className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                  <span>Search</span>
                </Link>
                <Link
                  to="/safety"
                  onClick={() => setActivePopover(null)}
                  className="p-2.5 rounded-[4px] hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex flex-col items-center gap-1.5"
                >
                  <LifeBuoy className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                  <span>Safety</span>
                </Link>
                <Link
                  to={user ? '/trips' : '/login'}
                  onClick={() => setActivePopover(null)}
                  className="p-2.5 rounded-[4px] hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex flex-col items-center gap-1.5"
                >
                  <CalendarClock className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                  <span>Trips</span>
                </Link>
                <Link
                  to={user ? '/alerts/settings' : '/login'}
                  onClick={() => setActivePopover(null)}
                  className="p-2.5 rounded-[4px] hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex flex-col items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                  <span>Alerts</span>
                </Link>
                <Link
                  to={user ? '/notifications' : '/login'}
                  onClick={() => setActivePopover(null)}
                  className="p-2.5 rounded-[4px] hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex flex-col items-center gap-1.5"
                >
                  <Bell className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                  <span>Inbox</span>
                </Link>
                <Link
                  to={user ? '/dashboard' : '/explore'}
                  onClick={() => setActivePopover(null)}
                  className="p-2.5 rounded-[4px] hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex flex-col items-center gap-1.5"
                >
                  {user ? (
                    <>
                      <LayoutDashboard className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                      <span>Workspace</span>
                    </>
                  ) : (
                    <>
                      <Globe2 className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                      <span>World</span>
                    </>
                  )}
                </Link>
                <Link
                  to="/report"
                  onClick={() => setActivePopover(null)}
                  className="p-2.5 rounded-[4px] hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex flex-col items-center gap-1.5"
                >
                  <Flag className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                  <span>Report</span>
                </Link>
                <Link
                  to={user?.role === 'ADMIN' ? '/admin' : '/login'}
                  onClick={() => setActivePopover(null)}
                  className="p-2.5 rounded-[4px] hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex flex-col items-center gap-1.5"
                >
                  {user?.role === 'ADMIN' ? (
                    <>
                      <ShieldAlert className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                      <span>Admin</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
                      <span>Sign in</span>
                    </>
                  )}
                </Link>
              </div>
            </div>
          )}

          {/* Account Avatar Popover */}
          {activePopover === 'account' && (
            <div
              role="dialog"
              aria-label="Account panel"
              className="absolute right-0 top-12 w-72 sm:w-80 rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-4 z-50 space-y-4"
            >
              {user ? (
                <>
                  <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                    <span className="w-11 h-11 rounded-full bg-[#14213D] text-[#FFC629] font-extrabold text-lg inline-flex items-center justify-center shrink-0">
                      {avatarInitial}
                    </span>
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm text-[#14213D] dark:text-white truncate">
                        {user.name}
                      </div>
                      <div className="text-xs text-[#4A5568] dark:text-slate-300 truncate">{user.email}</div>
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded-[4px] bg-[#EDF2F5] dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-[10px] font-extrabold uppercase">
                        {user.role}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Link
                      to="/dashboard"
                      onClick={() => setActivePopover(null)}
                      className="block w-full text-center px-4 py-2 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] font-bold text-sm"
                    >
                      Open Traveler Workspace
                    </Link>
                    {user.role === 'ADMIN' && (
                      <Link
                        to="/admin"
                        onClick={() => setActivePopover(null)}
                        className="block w-full text-center px-4 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] font-bold text-sm"
                      >
                        Admin Control Panel
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] text-sm font-bold"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                    <span className="w-11 h-11 rounded-full bg-[#4A5568] text-white font-extrabold text-lg inline-flex items-center justify-center shrink-0">
                      S
                    </span>
                    <div>
                      <div className="font-extrabold text-sm text-[#14213D] dark:text-white">SafeWay Account</div>
                      <div className="text-xs text-[#4A5568] dark:text-slate-300">
                        Sign in to manage trips and risk alerts
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Link
                      to="/login"
                      onClick={() => setActivePopover(null)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] font-extrabold text-sm"
                    >
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setActivePopover(null)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] text-sm font-bold"
                    >
                      <UserPlus className="w-4 h-4" aria-hidden="true" />
                      Create account
                    </Link>
                  </div>
                </>
              )}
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
          <Link
            to="/search"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-sm font-semibold text-[#14213D] dark:text-slate-200"
          >
            Search destinations
          </Link>
          <Link
            to="/explore"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-sm font-semibold text-[#14213D] dark:text-slate-200"
          >
            World directory (Countries, States & Cities)
          </Link>
          <Link
            to="/safety"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-sm font-semibold text-[#14213D] dark:text-slate-200"
          >
            Safety guide & contacts
          </Link>
          <Link
            to="/report"
            onClick={() => setMenuOpen(false)}
            className="block py-1.5 text-sm font-semibold text-[#14213D] dark:text-slate-200"
          >
            Report an issue
          </Link>
          {!user ? (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="w-full text-center px-4 py-2 rounded-[4px] border border-slate-300 dark:border-slate-700 text-sm font-semibold"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="w-full text-center px-4 py-2 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] text-sm font-bold"
              >
                Create account
              </Link>
            </div>
          ) : (
            <div className="pt-2 space-y-2 border-t border-slate-200 dark:border-slate-700">
              <Link
                to="/trips"
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-sm font-semibold text-[#14213D] dark:text-slate-200"
              >
                Travel plans
              </Link>
              <Link
                to="/alerts/settings"
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-sm font-semibold text-[#14213D] dark:text-slate-200"
              >
                Alert settings
              </Link>
              <Link
                to="/notifications"
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-sm font-semibold text-[#14213D] dark:text-slate-200"
              >
                Notifications
              </Link>
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-sm font-semibold text-[#1D5FBF] dark:text-blue-400"
              >
                Dashboard ({user.role})
              </Link>
              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  onClick={() => setMenuOpen(false)}
                  className="block py-1.5 text-sm font-semibold text-[#1D5FBF] dark:text-amber-400"
                >
                  Admin panel
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left py-1.5 text-sm font-semibold text-rose-700 dark:text-rose-400"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
