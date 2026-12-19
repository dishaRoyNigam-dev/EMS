import { Link } from 'react-router-dom';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-slate-800">403</h1>
        <p className="text-slate-500 mt-2">You don't have access to this page.</p>
        <Link
          to="/"
          className="inline-block mt-6 px-5 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}