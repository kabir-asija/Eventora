import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { events, organizations } from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import LandingPageBuilder from "@/components/events/landing-page-builder";

async function BuilderContent({ params }) {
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
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <p className="text-sm font-medium text-indigo-600">
            Event landing page
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Customize your landing page
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Build the public page for {event.name}.
          </p>
        </div>

        <LandingPageBuilder
          eventId={event.id}
          event={{
            name: event.name,
            description: event.description,
            category: event.category,
            startAt: event.startAt,
            endAt: event.endAt,
            venue: event.venue,
            eventMode: event.eventMode,
            organizerName: event.organizerName,
            contactEmail: event.contactEmail,
          }}
        />
      </div>
    </DashboardShell>
  );
}

export default function BuilderPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center text-sm text-slate-500">
          Loading landing page builder...
        </div>
      }
    >
      <BuilderContent params={params} />
    </Suspense>
  );
}
