import AdminLayout from './components/AdminLayout';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminListingsPage from './pages/AdminListingsPage';
import AdminUserDetailPage from './pages/AdminUserDetailPage';
import AdminUsersPage from './pages/AdminUsersPage';

// Bungkus `element` dengan role guard yang sudah ada di repo (hanya role "admin" + status "active").
export const adminRoutes = {
  path: '/admin',
  element: <AdminLayout />,
  children: [
    { index: true, element: <AdminDashboardPage /> },
    { path: 'users', element: <AdminUsersPage /> },
    { path: 'users/:id', element: <AdminUserDetailPage /> },
    { path: 'listings', element: <AdminListingsPage /> },
  ],
};
