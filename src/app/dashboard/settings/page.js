import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { organizations } from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import OrganizationSettingsForm from "@/components/dashboard/organization-settings-form";
import { Skeleton } from "@/components/ui/skelton";

async function SettingsContent() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.clerkUserId, userId))
    .limit(1);

  if (!organization) {
    redirect("/onboarding");
  }

  return (
    <DashboardShell>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-2 text-sm text-slate-500">
          Manage your organization profile and contact information.
        </p>
      </div>

      <OrganizationSettingsForm organization={organization} />
    </DashboardShell>
  );
}

function SettingsLoading() {
  return (
    <DashboardShell>
      <div className="mb-8 space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="max-w-3xl rounded-xl border border-slate-200 bg-white p-6">
        <Skeleton className="mb-3 h-6 w-48" />
        <Skeleton className="mb-8 h-4 w-72 max-w-full" />

        <div className="space-y-6">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index}>
              <Skeleton className="mb-2 h-4 w-32" />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          ))}
        </div>

        <div className="mt-8 flex justify-end">
          <Skeleton className="h-11 w-32 rounded-lg" />
        </div>
      </div>
    </DashboardShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsLoading />}>
      <SettingsContent />
    </Suspense>
  );
}
