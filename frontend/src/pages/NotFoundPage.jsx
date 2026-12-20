import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="text-center">
        <h1 className="text-7xl font-bold text-slate-800">404</h1>
        <p className="text-slate-500 mt-2 text-lg">Page not found</p>
        <p className="text-slate-400 text-sm mt-1">
          The page you're looking for doesn't exist.
        </p>
        <Link
          to="/"
          className="inline-block mt-6 px-5 py-2.5 bg-[#181548] text-white rounded-lg hover:bg-[#221d62] transition"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}