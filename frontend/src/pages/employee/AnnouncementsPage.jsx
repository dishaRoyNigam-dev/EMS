import { useAnnouncements } from '../../features/announcements/hooks';

const priorityColors = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-red-100 text-red-700',
};

export default function EmployeeAnnouncementsPage() {
  const { data: items = [], isLoading } = useAnnouncements();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Announcements</h1>
      {isLoading ? <p className="text-slate-400">Loading...</p> :
       items.length === 0 ? <div className="bg-white rounded-2xl p-10 text-center text-slate-400">No announcements</div> :
       <div className="space-y-3">
         {items.map((a) => (
           <div key={a._id} className="bg-white rounded-2xl shadow-sm p-5">
             <div className="flex items-center gap-2 mb-2">
               <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${priorityColors[a.priority]}`}>{a.priority}</span>
               {a.targetDepartment && (
                 <span className="px-2 py-0.5 rounded-full text-xs bg-indigo-100 text-indigo-700">{a.targetDepartment.name}</span>
               )}
             </div>
             <h3 className="font-semibold text-slate-800">{a.title}</h3>
             <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{a.content}</p>
             <p className="text-xs text-slate-400 mt-2">
               By {a.createdBy?.firstName} {a.createdBy?.lastName} · {new Date(a.createdAt).toLocaleDateString()}
             </p>
           </div>
         ))}
       </div>}
    </div>
  );
}