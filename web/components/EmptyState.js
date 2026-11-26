export default function EmptyState({ Icon, title, body, action }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-outer border border-dashed border-line-strong px-6 py-12 text-center">
      {Icon && (
        <span className="grid size-12 place-items-center rounded-full bg-surface text-muted">
          <Icon width={22} height={22} />
        </span>
      )}
      <h2 className="text-heading font-semibold">{title}</h2>
      {body && <p className="max-w-[42ch] text-sm text-muted">{body}</p>}
      {action}
    </div>
  );
}
