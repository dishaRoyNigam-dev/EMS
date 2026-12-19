import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const nav = [
  { to: '/admin', label: 'Dashboard', icon: '📊', end: true },
  { to: '/admin/employees', label: 'Employees', icon: '👥' },
  { to: '/admin/departments', label: 'Departments', icon: '🏢' },
  { to: '/admin/attendance', label: 'Attendance', icon: '🕐' },
  { to: '/admin/leaves', label: 'Leaves', icon: '🏖' },
  { to: '/admin/tasks', label: 'Tasks', icon: '✅' },
  { to: '/admin/salaries', label: 'Salaries', icon: '💰' },           // ← ADD
  { to: '/admin/announcements', label: 'Announcements', icon: '📢' }, // ← ADD
  { to: '/admin/holidays', label: 'Holidays', icon: '🎉' },           // ← ADD
  { to: '/admin/directory', label: 'Directory', icon: '📇' },          // ← ADD
  { to: '/admin/settings', label: 'Settings', icon: '⚙️' },            // ← ADD
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏢</span>
            <span className="font-bold text-lg">EMS</span>
          </div>
          <p className="text-xs text-slate-400 mt-1 capitalize">
            {user?.role?.replace('_', ' ')}
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="text-sm">
            <p className="font-medium truncate">
              {user?.employee?.firstName || user?.email}
            </p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="mt-3 w-full px-3 py-2 text-sm bg-slate-800 hover:bg-slate-700 rounded-lg"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}