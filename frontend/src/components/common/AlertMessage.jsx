export default function AlertMessage({
  type = 'danger',
  message,
  onClose,
  className = '',
}) {
  if (!message) return null;

  return (
    <div
      className={`alert alert-${type} ${
        onClose ? 'alert-dismissible' : ''
      } fade show ${className}`}
      role="alert"
    >
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          className="btn-close"
          aria-label="Close"
          onClick={onClose}
        />
      )}
    </div>
  );
}
