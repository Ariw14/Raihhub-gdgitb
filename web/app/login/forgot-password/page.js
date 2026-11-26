import AuthLayout from "@/components/AuthLayout";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export const metadata = { title: "Lupa kata sandi" };

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Lupa kata sandi"
      subtitle="Masukkan email untuk mengatur ulang kata sandi kamu."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}