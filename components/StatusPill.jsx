const TONE = { placed: "amber", confirmed: "", packed: "violet", shipped: "sky", delivered: "green", cancelled: "red" };

export function StatusPill({ status }) {
  return <span className={`pill ${TONE[status] ?? ""}`}>{status[0].toUpperCase() + status.slice(1)}</span>;
}
