export default function Select({
  label,
  id,
  error,
  options = [],
  placeholder = "Select an option",
  className = "",
  ...props
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? "true" : "false"}
        className={`min-h-11 w-full rounded-lg border bg-white px-3 text-base text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 ${
          error ? "border-red-500" : "border-slate-300"
        } ${className}`}
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
