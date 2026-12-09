import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getAdminStats,
  getBooks,
  getScholarProfile,
  queryPublications,
} from "@/lib/queries";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { PageSkeleton } from "@/components/PageSkeleton";

async function AdminContent() {
  await connection();
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    redirect("/admin/login");
  }

  const stats = await getAdminStats();
  const pubs = await queryPublications({ status: "all", page: 1, pageSize: 50 });
  const books = await getBooks({ includeDrafts: true, limit: 100 });
  const profile = await getScholarProfile();

  return (
    <AdminDashboardClient
      user={user}
      initialStats={stats}
      initialPublications={pubs.items}
      initialBooks={books}
      initialProfile={profile}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminContent />
    </Suspense>
  );
}
