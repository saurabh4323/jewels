import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Login" };

export default function Page() {
  return (
    <div className="container">
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </div>
  );
}
