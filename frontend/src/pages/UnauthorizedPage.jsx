import { Link } from 'react-router-dom';
import { IconArrowLeft } from '../components/Icons';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#181548]/10 text-[#181548] font-bold text-xl mb-4">
          403
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Access Restricted</h1>
        <p className="text-slate-500 text-sm mt-2">
          You don&apos;t have permission to view this page. Please sign in with an authorized account.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 bg-[#181548] text-white text-sm font-medium rounded-lg hover:bg-[#221d62] transition-colors"
        >
          <IconArrowLeft className="w-4 h-4" />
          Go Home
        </Link>
      </div>
    </div>
  );
}
