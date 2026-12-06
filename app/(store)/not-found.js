import Link from "next/link";
import { GiftIcon } from "@/components/Icons";

export default function NotFound() {
  return (
    <div className="container empty">
      <div className="empty-ic"><GiftIcon /></div>
      <h2>Page not found</h2>
      <p>The page you are looking for has moved or no longer exists.</p>
      <Link href="/" className="btn mt-16">Back to Home</Link>
    </div>
  );
}
