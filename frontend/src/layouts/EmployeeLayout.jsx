import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  IconCalendar,
  IconClock,
  IconClose,
  IconDashboard,
  IconDirectory,
  IconHoliday,
  IconLogout,
  IconMegaphone,
  IconMenu,
  IconSalary,
  IconShield,
  IconTasks,
} from '../components/Icons';

const nav = [
  { to: '/me', label: 'Dashboard', icon: IconDashboard, end: true },
  { to: '/me/attendance', label: 'My Attendance', icon: IconClock },
  { to: '/me/leaves', label: 'My Leaves', icon: IconCalendar },
  { to: '/me/tasks', label: 'My Tasks', icon: IconTasks },
  { to: '/me/salary', label: 'My Salary', icon: IconSalary },
  { to: '/me/announcements', label: 'Announcements', icon: IconMegaphone },
  { to: '/me/holidays', label: 'Holidays', icon: IconHoliday },
  { to: '/me/directory', label: 'Directory', icon: IconDirectory },
  { to: '/me/password', label: 'Change Password', icon: IconShield },
];

const portalLabelFor = (role) =>
  role === 'admin'
    ? 'Admin Portal'
    : role === 'team_lead'
    ? 'Team Lead Portal'
    : 'Employee Portal';

const roleBadgeFor = (role) =>
  role === 'admin'
    ? 'Admin'
    : role === 'team_lead'
    ? 'Team Lead'
    : 'Employee';

export default function EmployeeLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const displayName = user?.employee?.firstName
    ? `${user.employee.firstName} ${user.employee.lastName || ''}`.trim()
    : user?.email || 'Employee';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const portalLabel = portalLabelFor(user?.role);
  const roleBadge = roleBadgeFor(user?.role);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#181548] text-white">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-sm font-bold tracking-tight">
            E
          </div>
          <div>
            <span className="font-bold text-base tracking-tight block leading-none">
              EMS
            </span>
            <span className="text-[11px] text-[#b7b4d9] mt-1 block">
              {portalLabel}
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          aria-label="Close navigation"
        >
          <IconClose className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-white/15 text-white shadow-xs'
                    : 'text-[#c5c2e4] hover:bg-white/8 hover:text-white'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0 opacity-90" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-1">
          <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center text-xs font-semibold text-white shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {displayName}
            </p>
            <p className="text-xs text-[#b7b4d9] truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-3.5 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#e2e0f5] bg-white/8 hover:bg-white/15 rounded-xl transition-colors"
        >
          <IconLogout className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10 shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <IconMenu className="w-5 h-5" />
            </button>
            <span className="font-bold text-slate-900 text-base">EMS</span>
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#181548]/10 text-[#181548]">
            {roleBadge}
          </span>
        </header>

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}