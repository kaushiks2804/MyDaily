import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { GameProvider } from './context/GameContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './layouts/AppLayout';
import { FullScreenLoader } from './components/ui/LoadingSpinner';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { TasksPage } from './pages/TasksPage';
import { ChecklistsPage } from './pages/ChecklistsPage';
import { ChecklistStudioPage } from './pages/ChecklistStudioPage';
import { ChecklistDetailPage } from './pages/ChecklistDetailPage';
import { CalendarPage } from './pages/CalendarPage';
import { LeaguesPage } from './pages/LeaguesPage';
import { SettingsPage } from './pages/SettingsPage';

function RootRoute() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <LandingPage />;
  return <AppLayout />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <GameProvider>
            <Routes>
              <Route path="/welcome" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Public Landing when signed out, Dashboard inside AppLayout when signed in */}
              <Route path="/" element={<RootRoute />}>
                <Route index element={<DashboardPage />} />
              </Route>

              {/* Protected Workspace Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/tasks" element={<TasksPage />} />
                  <Route path="/checklists" element={<ChecklistsPage />} />
                  <Route path="/checklists/new" element={<ChecklistStudioPage />} />
                  <Route path="/checklists/:id" element={<ChecklistDetailPage />} />
                  <Route path="/calendar" element={<CalendarPage />} />
                  <Route path="/leagues" element={<LeaguesPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </GameProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
