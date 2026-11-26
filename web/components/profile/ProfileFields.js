"use client";

export const toOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }));

export function Field({ label, hint, error, children, required = false }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <span>
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-err">
            *
          </span>
        )}
      </span>
      {children}
      {error ? (
        <span className="text-xs font-normal text-err">{error}</span>
      ) : (
        hint && <span className="text-xs font-normal text-muted">{hint}</span>
      )}
    </label>
  );
}

export function Chips({ legend, options, value, onChange, hint, error, required = false }) {
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-medium">
        {legend}
        {required && (
          <span aria-hidden="true" className="ml-1 text-err">
            *
          </span>
        )}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(o.value)}
              className={`min-h-tap rounded-full border px-3.5 text-sm transition-colors ${
                on ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line-strong hover:border-accent"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {error ? (
        <p className="text-xs text-err">{error}</p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </fieldset>
  );
}
