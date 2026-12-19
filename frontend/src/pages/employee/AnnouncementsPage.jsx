import { useAnnouncements } from '../../features/announcements/hooks';

const priorityColors = {
  low: 'bg-slate-100 text-slate-700 border border-slate-200/80',
  medium: 'bg-blue-50 text-blue-700 border border-blue-200/80',
  high: 'bg-rose-50 text-rose-700 border border-rose-200/80',
};

export default function EmployeeAnnouncementsPage() {
  const { data: items = [], isLoading } = useAnnouncements();

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Announcements</h1>
        <p className="text-slate-500 text-sm mt-1">Company updates and notices</p>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
          Loading announcements...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400">
          No announcements
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <div
              key={a._id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5"
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${priorityColors[a.priority]}`}
                >
                  {a.priority}
                </span>
                {a.targetDepartment && (
                  <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#181548]/10 text-[#181548]">
                    {a.targetDepartment.name}
                  </span>
                )}
              </div>
              <h3 className="font-semibold text-slate-900 text-base">{a.title}</h3>
              <p className="text-sm text-slate-600 mt-1.5 whitespace-pre-wrap leading-relaxed">
                {a.content}
              </p>
              <p className="text-xs text-slate-400 mt-3">
                By {a.createdBy?.firstName} {a.createdBy?.lastName} ·{' '}
                {new Date(a.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
