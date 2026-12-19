import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Footer } from './components/Footer.jsx';
import { Navbar } from './components/Navbar.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AdminPage } from './pages/AdminPage.jsx';
import { AlertSettingsPage } from './pages/AlertSettingsPage.jsx';
import { DestinationStatusPage } from './pages/DestinationStatusPage.jsx';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ReportIssuePage } from './pages/ReportIssuePage.jsx';
import { ResetPasswordPage } from './pages/ResetPasswordPage.jsx';
import { SafetyGuidePage } from './pages/SafetyGuidePage.jsx';
import { SearchPage } from './pages/SearchPage.jsx';
import { TripsPage } from './pages/TripsPage.jsx';
import { WorldExplorerPage } from './pages/WorldExplorerPage.jsx';
import { WorkspacePage } from './pages/WorkspacePage.jsx';

export function AppRoutes() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] dark:bg-[#111827] text-[#14213D] dark:text-slate-100">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/explore" element={<WorldExplorerPage />} />
          <Route path="/destinations/:slug" element={<DestinationStatusPage />} />
          <Route path="/safety" element={<SafetyGuidePage />} />
          <Route path="/report" element={<ReportIssuePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <WorkspacePage section="Traveler Workspace" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/trips"
            element={
              <ProtectedRoute>
                <TripsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/alerts/settings"
            element={
              <ProtectedRoute>
                <AlertSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
