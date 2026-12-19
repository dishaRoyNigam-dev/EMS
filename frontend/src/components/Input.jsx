export default function Input({ label, error, className = '', ...rest }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-xs font-medium text-slate-700 mb-1.5">
          {label}
        </label>
      )}
      <input
        className={`w-full px-3.5 py-2 bg-white border rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-[#181548]/20 focus:border-[#181548] ${
          error ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500' : 'border-slate-200'
        }`}
        {...rest}
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}
