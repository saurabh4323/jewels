"use client";

import { ToolIcon } from "@/components/Icons";

export default function StoreError({ reset }) {
  return (
    <div className="container empty">
      <div className="empty-ic"><ToolIcon /></div>
      <h2>We&apos;ll be right back</h2>
      <p>The store couldn&apos;t load right now. Please try again in a moment.</p>
      <button className="btn mt-16" onClick={() => reset()}>Try again</button>
    </div>
  );
}
