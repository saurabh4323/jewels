"use client";

export default function StoreError({ reset }) {
  return (
    <div className="container empty">
      <div style={{ fontSize: 50 }}>🛠️</div>
      <h2>We&apos;ll be right back</h2>
      <p>The store couldn&apos;t load right now. Please try again in a moment.</p>
      <button className="btn mt-16" onClick={() => reset()}>Try again</button>
    </div>
  );
}
