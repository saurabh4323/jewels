import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Admin Login" };

export default function AdminLogin() {
  return (
    <div style={{ minHeight: "100vh", background: "#f6f6f3", padding: "40px 20px" }}>
      <Suspense>
        <AuthForm mode="login" admin />
      </Suspense>
    </div>
  );
}
