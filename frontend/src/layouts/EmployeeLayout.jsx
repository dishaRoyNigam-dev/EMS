import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const nav = [
  { to: '/me', label: 'Dashboard', icon: '🏠', end: true },
  { to: '/me/attendance', label: 'My Attendance', icon: '🕐' },
  { to: '/me/leaves', label: 'My Leaves', icon: '🏖' },
  { to: '/me/tasks', label: 'My Tasks', icon: '✅' },
  { to: '/me/salary', label: 'My Salary', icon: '💰' },              // ← ADD
  { to: '/me/announcements', label: 'Announcements', icon: '📢' },   // ← ADD
  { to: '/me/holidays', label: 'Holidays', icon: '🎉' },             // ← ADD
  { to: '/me/directory', label: 'Directory', icon: '📇' },            // ← ADD
];

export default function EmployeeLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="w-64 bg-indigo-900 text-indigo-100 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-indigo-800">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏢</span>
            <span className="font-bold text-lg">EMS</span>
          </div>
          <p className="text-xs text-indigo-300 mt-1">Employee</p>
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
                    : 'text-indigo-200 hover:bg-indigo-800 hover:text-white'
                }`
              }
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-indigo-800">
          <div className="text-sm">
            <p className="font-medium truncate">
              {user?.employee?.firstName || user?.email}
            </p>
            <p className="text-xs text-indigo-300 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="mt-3 w-full px-3 py-2 text-sm bg-indigo-800 hover:bg-indigo-700 rounded-lg"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}