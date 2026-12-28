import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getInfrastructureStatus } from "@/lib/db";
import {
  getAdminStats,
  getBooks,
  getNotificationCampaigns,
  getScholarProfile,
  queryContactMessages,
  queryPublications,
  querySubscribers,
} from "@/lib/queries";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { PageSkeleton } from "@/components/PageSkeleton";

export const metadata: Metadata = {
  title: "لوحة الإدارة | مجلة مليبار الرقمية",
  robots: { index: false, follow: false },
};

async function AdminContent() {
  await connection();
  const user = await requireAdmin();
  if (!user) {
    redirect("/admin/login");
  }

  const [stats, pubs, books, profile, subsResult, contactsResult, campaigns] =
    await Promise.all([
      getAdminStats(),
      queryPublications({ status: "all", page: 1, pageSize: 100 }),
      getBooks({ includeDrafts: true, limit: 100 }),
      getScholarProfile(),
      querySubscribers({ status: "all" }),
      queryContactMessages({ status: "all" }),
      getNotificationCampaigns(30),
    ]);

  const infrastructure = getInfrastructureStatus();

  return (
    <AdminDashboardClient
      user={user}
      initialStats={stats}
      initialPublications={pubs.items}
      initialBooks={books}
      initialProfile={profile}
      initialSubscribers={subsResult.items}
      initialContactMessages={contactsResult.items}
      initialContactCounts={contactsResult.counts}
      contactTableReady={contactsResult.tableReady}
      initialCampaigns={campaigns}
      infrastructure={infrastructure}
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
