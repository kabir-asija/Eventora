
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { eq, and } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";

import { db } from "@/lib/db";
import { organizations, events } from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import TicketManager from "@/components/events/ticket-manager";

async function TicketsContent({ params }) {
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
    .where(
      and(
        eq(events.id, id),
        eq(events.organizationId, organization.id)
      )
    )
    .limit(1);

  if (!event) notFound();

  return (
    <DashboardShell organizationName={organization.name}>
      <div className="space-y-6">
        <div>
          <p className="text-sm text-slate-500">
            <a
              href={`/dashboard/events/${event.id}`}
              className="hover:text-indigo-600"
            >
              {event.name}
            </a>
            {" / Tickets"}
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Ticket Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Create and manage ticket categories, quantities and registration periods.
          </p>
        </div>

        <TicketManager eventId={event.id} />
      </div>
    </DashboardShell>
  );
}

export default function TicketsPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500">
          Loading ticket management...
        </div>
      }
    >
      <TicketsContent params={params} />
    </Suspense>
  );
}
