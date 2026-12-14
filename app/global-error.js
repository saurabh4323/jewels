"use client";

// Shown when the root layout itself fails (e.g. the database is unreachable).
export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#fbf1ec" }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#9c6b3e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: "block", margin: "0 auto" }}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4Z" /></svg>
          <h2>We&apos;ll be right back</h2>
          <p style={{ color: "#666" }}>The store couldn&apos;t load right now. Please try again in a moment.</p>
          <button
            onClick={() => reset()}
            style={{ background: "#9c6b3e", color: "#fff", border: 0, borderRadius: 10, padding: "11px 20px", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
