import AuthLayout from "@/components/AuthLayout";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export const metadata = { title: "Lupa Password" };

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Lupa Password"
      subtitle="Masukkan email untuk mengatur ulang password kamu."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}