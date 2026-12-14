// A slow, endless band of serif words. The list is rendered twice so the CSS loop
// (translate to -50%) is seamless; the copy is hidden from screen readers.
const WORDS = ["Handcrafted with care", "Personalised for you", "Gift-ready, always", "Made to be treasured", "Dispatched in 24 hours"];

export default function Marquee({ words = WORDS }) {
  const row = (hidden) => (
    <div className="marquee-row" aria-hidden={hidden || undefined}>
      {words.map((w) => (
        <span key={w}>{w}<i aria-hidden="true" /></span>
      ))}
    </div>
  );
  return (
    <section className="marquee" aria-label="Our promise">
      <div className="marquee-track">{row(false)}{row(true)}</div>
    </section>
  );
}
