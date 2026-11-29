export default function EmptyState({ icon = 'bi-inbox', title, message, action }) {
  return (
    <div className="panel text-center px-3 py-5">
      <i className={`bi ${icon} empty-icon`} aria-hidden="true" />
      <h2 className="h5 mt-2">{title}</h2>
      {message && <p className="text-stone mx-auto mb-3" style={{ maxWidth: '32rem' }}>{message}</p>}
      {action}
    </div>
  );
}
