import { Suspense } from "react";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { desc, eq, count } from "drizzle-orm";
import {
  CalendarDays,
  MapPin,
  Plus,
  Pencil,
  ExternalLink,
  Ticket,
  Layout,
  Users,
} from "lucide-react";

import { db } from "@/lib/db";
import { organizations, events, registrations } from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { Skeleton } from "@/components/ui/skelton";

function formatDate(date) {
  if (!date) return "Date not set";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

function getEventStatus(event, now) {
  if (event.status === "cancelled") return "cancelled";
  if (event.status === "draft") return "draft";

  if (event.status === "published" && event.endAt) {
    if (new Date(event.endAt) <= now) return "completed";
  }

  return event.status;
}

function StatusBadge({ status }) {
  const styles = {
    published: "bg-emerald-50 text-emerald-700",
    draft: "bg-amber-50 text-amber-700",
    cancelled: "bg-red-50 text-red-700",
    completed: "bg-slate-100 text-slate-700",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

async function EventsContent() {
  const { userId } = await auth();

  if (!userId) {
    return <p>Please sign in to view your events.</p>;
  }

  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.clerkUserId, userId))
    .limit(1);

  if (!organization) {
    return <p>Organization not found.</p>;
  }

  const allEvents = await db
    .select()
    .from(events)
    .where(eq(events.organizationId, organization.id))
    .orderBy(desc(events.createdAt));

  const registrationCounts = await db
    .select({
      eventId: registrations.eventId,
      total: count(),
    })
    .from(registrations)
    .groupBy(registrations.eventId);

  const countByEvent = Object.fromEntries(
    registrationCounts.map((item) => [item.eventId, Number(item.total)]),
  );

  const now = new Date();

  const eventsWithStatus = allEvents.map((event) => ({
    ...event,
    displayStatus: getEventStatus(event, now),
    registrationCount: countByEvent[event.id] || 0,
  }));

  const liveCount = eventsWithStatus.filter(
    (event) => event.displayStatus === "published",
  ).length;

  const draftCount = eventsWithStatus.filter(
    (event) => event.displayStatus === "draft",
  ).length;

  const completedCount = eventsWithStatus.filter(
    (event) => event.displayStatus === "completed",
  ).length;

  const cancelledCount = eventsWithStatus.filter(
    (event) => event.displayStatus === "cancelled",
  ).length;

  const totalRegistrations = eventsWithStatus.reduce(
    (total, event) => total + event.registrationCount,
    0,
  );

  return (
    <DashboardShell organizationName={organization.name}>
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Events
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Create, manage and track all your events.
            </p>
          </div>

          <Link
            href="/dashboard/events/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus size={17} />
            Create event
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            label="Total events"
            value={allEvents.length}
            icon={<CalendarDays size={19} />}
          />

          <StatCard
            label="Live events"
            value={liveCount}
            icon={<ExternalLink size={19} />}
            color="text-emerald-600"
          />

          <StatCard
            label="Drafts"
            value={draftCount}
            icon={<Pencil size={19} />}
            color="text-amber-600"
          />

          <StatCard
            label="Completed"
            value={completedCount}
            icon={<CalendarDays size={19} />}
            color="text-slate-600"
          />

          <StatCard
            label="Cancelled"
            value={cancelledCount}
            icon={<CalendarDays size={19} />}
            color="text-red-600"
          />

          <StatCard
            label="Total registrations"
            value={totalRegistrations}
            icon={<Users size={19} />}
            color="text-indigo-600"
          />
        </div>

        {allEvents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <CalendarDays className="mx-auto text-slate-400" size={36} />

            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              No events yet
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Create your first event to get started.
            </p>

            <Link
              href="/dashboard/events/new"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={16} />
              Create your first event
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {eventsWithStatus.map((event) => (
              <div
                key={event.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-lg font-semibold text-slate-900">
                        {event.name}
                      </h2>

                      <StatusBadge status={event.displayStatus} />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={15} />
                        {formatDate(event.startAt)}
                      </span>

                      {event.venue && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={15} />
                          {event.venue}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
                          <Users size={16} className="text-indigo-600" />
                          {event.registrationCount} registrations
                        </span>

                        {event.maxRegistrations ? (
                          <span className="text-sm text-slate-500">
                            {Math.min(
                              100,
                              Math.round(
                                (event.registrationCount /
                                  event.maxRegistrations) *
                                  100,
                              ),
                            )}
                            % capacity filled
                          </span>
                        ) : (
                          <span className="text-sm text-slate-500">
                            Unlimited capacity
                          </span>
                        )}
                      </div>

                      {event.maxRegistrations && (
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                (event.registrationCount /
                                  event.maxRegistrations) *
                                  100,
                              )}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/dashboard/events/${event.id}`}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil size={15} />
                      Manage
                    </Link>

                    <Link
                      href={`/dashboard/events/${event.id}/tickets`}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Ticket size={15} />
                      Tickets
                    </Link>

                    <Link
                      href={`/dashboard/events/${event.id}/builder`}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Layout size={15} />
                      Builder
                    </Link>

                    {(event.status === "published" ||
                      event.status === "cancelled") && (
                      <Link
                        href={`/events/${event.slug}`}
                        target="_blank"
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <ExternalLink size={15} />
                        View page
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

function StatCard({ label, value, icon, color = "text-indigo-600" }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <span className={color}>{icon}</span>
      </div>

      <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

export default function EventsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8 p-6 md:p-8">
          {/* Page heading */}
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-8 w-40" />
              <Skeleton className="h-4 w-64" />
            </div>
            <Skeleton className="h-10 w-32 rounded-lg" />
          </div>

          {/* Statistics cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-5 rounded" />
                </div>
                <Skeleton className="mt-4 h-9 w-16" />
              </div>
            ))}
          </div>

          {/* Event cards */}
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row">
                  <div className="flex-1 space-y-4">
                    <Skeleton className="h-6 w-56" />
                    <Skeleton className="h-4 w-72" />
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-2 w-full rounded-full" />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Skeleton className="h-9 w-24 rounded-lg" />
                    <Skeleton className="h-9 w-24 rounded-lg" />
                    <Skeleton className="h-9 w-24 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      }
    >
      <EventsContent />
    </Suspense>
  );
}
