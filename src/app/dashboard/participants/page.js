
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { organizations } from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import ParticipantsTable from "@/components/dashboard/participants-table";
import { Skeleton } from "@/components/ui/skelton";

async function ParticipantsContent() {
  const { userId } = await auth();

  if (!userId) redirect("/");

  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.clerkUserId, userId))
    .limit(1);

  if (!organization) redirect("/onboarding");

  return (
    <DashboardShell organizationName={organization.name}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Participants
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and manage registrations across your events.
          </p>
        </div>

        <ParticipantsTable />
      </div>
    </DashboardShell>
  );
}

export default function ParticipantsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 p-6 md:p-8">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-6 flex items-center justify-between">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-10 w-32" />
            </div>

            <div className="space-y-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-56" />
                  </div>
                  <Skeleton className="hidden h-4 w-28 md:block" />
                </div>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <ParticipantsContent />
    </Suspense>
  );
}
