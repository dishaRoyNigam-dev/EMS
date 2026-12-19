import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  IconArrowLeft,
  IconArrowRight,
  IconEye,
  IconEyeOff,
  IconShield,
  IconUser,
  IconUsers,
} from '../components/Icons';

const homeFor = (role) =>
  role === 'admin' || role === 'team_lead' ? '/admin' : '/me';

const PORTALS = [
  {
    id: 'admin',
    title: 'Admin Portal',
    description: 'Manage workforce, attendance, payroll & settings',
    icon: IconShield,
  },
  {
    id: 'team_lead',
    title: 'Team Lead Portal',
    description: 'Manage your team, assign tasks & approve leaves',
    icon: IconUsers,
  },
  {
    id: 'employee',
    title: 'Employee Portal',
    description: 'View attendance, leaves, tasks & payslips',
    icon: IconUser,
  },
];

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname;

  const [selectedPortal, setSelectedPortal] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      navigate(from || homeFor(user.role), { replace: true });
    }
  }, [user, loading, navigate, from]);

  const handleSelectPortal = (portalId) => {
    setSelectedPortal(portalId);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const u = await login(email.trim(), password);
      navigate(from || homeFor(u.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const activePortal = PORTALS.find((p) => p.id === selectedPortal);

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Brand Panel */}
      <div
        className="relative flex flex-col justify-center px-8 py-12 sm:px-14 lg:px-20 text-white overflow-hidden"
        style={{
          backgroundColor: '#181548',
          backgroundImage:
            'radial-gradient(circle at 15% 15%, rgba(62, 52, 165, 0.55) 0%, rgba(24, 21, 72, 0) 55%), linear-gradient(160deg, #1d1958 0%, #151240 60%, #110e36 100%)',
        }}
      >
        <div className="relative z-10 max-w-md">
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.15] text-white">
            Employee
            <br />
            Management System
          </h1>
          <p className="mt-5 text-sm sm:text-base leading-relaxed text-[#b7b4d9]">
            Streamline your workforce operations, track attendance, manage
            payroll, and empower your team securely.
          </p>
        </div>
      </div>

      {/* Right Portal / Sign-In Panel */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 bg-white">
        <div className="w-full max-w-[400px] mx-auto">
          {!selectedPortal ? (
            <>
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Welcome Back
                </h2>
                <p className="text-sm text-slate-500 mt-1.5">
                  Select your portal to securely access the system.
                </p>
              </div>

              <div className="mt-8 space-y-3.5">
                {PORTALS.map((portal) => (
                  <button
                    key={portal.id}
                    type="button"
                    onClick={() => handleSelectPortal(portal.id)}
                    className="group w-full flex items-center justify-between px-5 py-4.5 bg-slate-50/80 hover:bg-slate-100/80 border border-slate-200/80 hover:border-[#181548]/30 rounded-xl text-left transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#181548]/20"
                  >
                    <div>
                      <span className="block text-[15px] font-medium text-slate-900 group-hover:text-[#181548] transition-colors">
                        {portal.title}
                      </span>
                      <span className="block text-xs text-slate-500 mt-0.5">
                        {portal.description}
                      </span>
                    </div>
                    <IconArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#181548] group-hover:translate-x-0.5 transition-all shrink-0 ml-4" />
                  </button>
                ))}
              </div>

              <p className="mt-8 text-xs text-slate-400">
                &copy; {new Date().getFullYear()} EMS. All rights reserved.
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setSelectedPortal(null);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#181548] transition-colors mb-6"
              >
                <IconArrowLeft className="w-3.5 h-3.5" />
                Back to portals
              </button>

              <div className="flex items-center gap-2.5 mb-2">
                {activePortal && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#181548]/8 text-[#181548]">
                    <activePortal.icon className="w-3.5 h-3.5" />
                    {activePortal.title}
                  </span>
                )}
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Sign in
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Enter your credentials to access your{' '}
                {selectedPortal === 'admin'
                  ? 'admin'
                  : selectedPortal === 'team_lead'
                  ? 'team lead'
                  : 'employee'}{' '}
                workspace.
              </p>

              {error && (
                <div className="mt-5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Email address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    autoFocus
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548] transition-colors"
                    placeholder="you@company.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className="w-full px-3.5 py-2.5 pr-10 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548] transition-colors"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <IconEyeOff className="w-4 h-4" />
                      ) : (
                        <IconEye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#181548] hover:bg-[#221d62] active:bg-[#110e38] disabled:opacity-60 text-white text-sm font-medium py-2.5 rounded-xl shadow-sm transition-all duration-150"
                >
                  {submitting ? 'Signing in...' : 'Sign in'}
                </button>
              </form>

              {(selectedPortal === 'admin' || selectedPortal === 'team_lead') && (
                <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500">
                  {selectedPortal === 'admin' ? (
                    <>
                      Demo admin:{' '}
                      <code className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                        admin@ems.com
                      </code>{' '}
                      /{' '}
                      <code className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                        Admin@123
                      </code>
                    </>
                  ) : (
                    <>
                      Demo team lead:{' '}
                      <code className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                        lead@ems.com
                      </code>{' '}
                      /{' '}
                      <code className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                        Lead@123
                      </code>
                    </>
                  )}
                </div>
              )}

              <p className="mt-8 text-xs text-slate-400">
                &copy; {new Date().getFullYear()} EMS. All rights reserved.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}