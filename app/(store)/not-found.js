import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container empty">
      <div style={{ fontSize: 50 }}>🎁</div>
      <h2>Page not found</h2>
      <p>The page you are looking for has moved or no longer exists.</p>
      <Link href="/" className="btn mt-16">Back to Home</Link>
    </div>
  );
}
