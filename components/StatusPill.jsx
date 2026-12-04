export function StatusPill({ status }) {
  const cls = status === "cancelled" ? "red" : status === "delivered" ? "green" : "";
  return <span className={`pill ${cls}`}>{status[0].toUpperCase() + status.slice(1)}</span>;
}
