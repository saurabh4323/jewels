import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Create Account" };

export default function Page() {
  return (
    <div className="container">
      <Suspense>
        <AuthForm mode="register" />
      </Suspense>
    </div>
  );
}
