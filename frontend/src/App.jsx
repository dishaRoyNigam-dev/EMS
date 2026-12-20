import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import EmployeeLayout from './layouts/EmployeeLayout';
import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/admin/DashboardPage';
import EmployeesPage from './pages/admin/EmployeesPage';
import DepartmentsPage from './pages/admin/DepartmentsPage';
import AdminAttendancePage from './pages/admin/AttendancePage';
import AdminLeavesPage from './pages/admin/LeavesPage';           // ← NEW
import EmployeeDashboard from './pages/employee/Dashboard';
import MyAttendancePage from './pages/employee/MyAttendancePage';
import MyLeavesPage from './pages/employee/MyLeavesPage';         // ← NEW
import UnauthorizedPage from './pages/UnauthorizedPage';
import AdminTasksPage from './pages/admin/TasksPage';
import MyTasksPage from './pages/employee/MyTasksPage';
import AdminSalariesPage from './pages/admin/SalariesPage';
import AdminAnnouncementsPage from './pages/admin/AnnouncementsPage';
import AdminHolidaysPage from './pages/admin/HolidaysPage';
import AdminSettingsPage from './pages/admin/SettingsPage';
import EmployeeAnnouncementsPage from './pages/employee/AnnouncementsPage';
import EmployeeHolidaysPage from './pages/employee/HolidaysPage';
import MySalaryPage from './pages/employee/MySalaryPage';
import DirectoryPage from './pages/shared/DirectoryPage';
import NotFoundPage from './pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* ===== ADMIN + TEAM LEAD ===== */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'team_lead']}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="employees" element={<EmployeesPage />} />
                <Route path="departments" element={<DepartmentsPage />} />
                <Route path="attendance" element={<AdminAttendancePage />} />
                <Route path="leaves" element={<AdminLeavesPage />} />         {/* ← HERE */}
                <Route path="tasks" element={<AdminTasksPage />} />
                <Route path="salaries" element={<AdminSalariesPage />} />
<Route path="announcements" element={<AdminAnnouncementsPage />} />
<Route path="holidays" element={<AdminHolidaysPage />} />
<Route path="directory" element={<DirectoryPage />} />
<Route path="settings" element={<AdminSettingsPage />} />
              </Route>

              {/* ===== EMPLOYEE (all roles for own view) ===== */}
              <Route
                path="/me"
                element={
                  <ProtectedRoute>
                    <EmployeeLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<EmployeeDashboard />} />
                <Route path="attendance" element={<MyAttendancePage />} />
                <Route path="leaves" element={<MyLeavesPage />} />            {/* ← HERE */}
                <Route path="tasks" element={<MyTasksPage />} />
                <Route path="salary" element={<MySalaryPage />} />
<Route path="announcements" element={<EmployeeAnnouncementsPage />} />
<Route path="holidays" element={<EmployeeHolidaysPage />} />
<Route path="directory" element={<DirectoryPage />} />
              </Route>

              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}