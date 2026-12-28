import type { Metadata } from "next";
import { isPreviewReadOnlyDemoMode } from "@/lib/db";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = {
  title: "دخول الإدارة | مجلة مليبار الرقمية",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return <AdminLoginForm previewUnavailable={isPreviewReadOnlyDemoMode()} />;
}
