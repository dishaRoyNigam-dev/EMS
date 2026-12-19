import { useAuth } from '../context/AuthContext';

export default function AdminHome() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow p-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Admin Home</h1>
            <p className="text-slate-500 mt-1">
              Welcome, {user?.employee?.firstName || user?.email}
            </p>
            <p className="text-xs text-slate-400 mt-1">Role: {user?.role}</p>
          </div>
          <button
            onClick={logout}
            className="px-4 py-2 bg-slate-800 text-white text-sm rounded-lg hover:bg-slate-700"
          >
            Logout
          </button>
        </div>
        <div className="mt-8 p-6 bg-slate-100 rounded-lg text-slate-600 text-sm">
          🚧 Dashboard coming in Phase 9. Auth works ✅
        </div>
      </div>
    </div>
  );
}