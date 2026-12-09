
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { organizations } from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import ParticipantsTable from "@/components/dashboard/participants-table";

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
        <div className="p-8 text-sm text-slate-500">
          Loading participants...
        </div>
      }
    >
      <ParticipantsContent />
    </Suspense>
  );
}
