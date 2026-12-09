import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { events, organizations } from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import EventForm from "@/components/events/event-form";

async function EditEventContent({ params }) {
  const { id } = await params;
  const { userId } = await auth();

  if (!userId) redirect("/");

  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.clerkUserId, userId))
    .limit(1);

  if (!organization) redirect("/onboarding");

  const [event] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), eq(events.organizationId, organization.id)))
    .limit(1);

  if (!event) notFound();

  return (
    <DashboardShell organizationName={organization.name}>
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Edit event</h1>
          <p className="mt-2 text-sm text-slate-500">
            Update your event details and save your changes.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <EventForm event={event} />
        </div>
      </div>
    </DashboardShell>
  );
}

export default function EditEventPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading event...
        </div>
      }
    >
      <EditEventContent params={params} />
    </Suspense>
  );
}
