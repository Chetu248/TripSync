import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute, PublicRoute, AdminRoute } from './guards';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { TripsListPage } from '@/features/trips/TripsListPage';
import { TripDetailPage } from '@/features/trips/TripDetailPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { AdminPage } from '@/features/admin/AdminPage';
import { InvitationAcceptPage } from '@/features/invitations/InvitationAcceptPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  // Invitation link works for both logged-out and logged-in users
  {
    path: '/invitations/accept',
    element: <InvitationAcceptPage />,
  },
  // Public routes (login/register)
  {
    element: <PublicRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  // Protected authenticated routes
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/trips', element: <TripsListPage /> },
          { path: '/trips/:tripId', element: <TripDetailPage /> },
          { path: '/notifications', element: <NotificationsPage /> },
          { path: '/profile', element: <ProfilePage /> },
        ],
      },
    ],
  },
  // Admin-only routes
  {
    element: <AdminRoute />,
    children: [
      {
        element: <AppShell />,
        children: [{ path: '/admin', element: <AdminPage /> }],
      },
    ],
  },
  // Fallback
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
]);
