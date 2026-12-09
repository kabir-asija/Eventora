import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { eq, and, count } from "drizzle-orm";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Globe,
  Pencil,
  Ticket,
} from "lucide-react";

import { db } from "@/lib/db";
import {
  events,
  organizations,
  registrations,
  ticketCategories,
} from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import PublishEventButton from "@/components/events/publish-event-button";
import CloseRegistrationButton from "@/components/events/close-registration-button";
import CancelEventButton from "@/components/events/cancel-event-button";
import DeleteEventButton from "@/components/events/delete-event-button";

async function EventDetailsContent({ params }) {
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

  const [{ totalRegistrations }] = await db
    .select({ totalRegistrations: count() })
    .from(registrations)
    .where(eq(registrations.eventId, id));

  const tickets = await db
    .select({
      quantity: ticketCategories.quantity,
      soldCount: ticketCategories.soldCount,
    })
    .from(ticketCategories)
    .where(eq(ticketCategories.eventId, id));

  const ticketCapacity = tickets.reduce(
    (total, ticket) => total + ticket.quantity,
    0,
  );

  const ticketSeatsRemaining = tickets.reduce(
    (total, ticket) => total + Math.max(0, ticket.quantity - ticket.soldCount),
    0,
  );

  const eventSeatsRemaining =
    event.maxRegistrations == null
      ? Infinity
      : Math.max(0, event.maxRegistrations - totalRegistrations);

  const availableSeats = Math.min(
    eventSeatsRemaining,
    tickets.length > 0 ? ticketSeatsRemaining : Infinity,
  );

  const effectiveCapacity = Math.min(
    event.maxRegistrations ?? Infinity,
    tickets.length > 0 ? ticketCapacity : Infinity,
  );

  const registrationPercentage =
    effectiveCapacity === Infinity || effectiveCapacity === 0
      ? null
      : Math.min(
          100,
          Math.round((totalRegistrations / effectiveCapacity) * 100),
        );

  const isUnlimited = effectiveCapacity === Infinity;

  const isRegistrationClosed =
    event.status !== "published" ||
    (event.registrationEnd && new Date(event.registrationEnd) <= new Date()) ||
    (event.endAt && new Date(event.endAt) <= new Date());

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "Not set";

  const statusStyles = {
    draft: "bg-slate-100 text-slate-700",
    published: "bg-emerald-100 text-emerald-700",
    cancelled: "bg-red-100 text-red-700",
    closed: "bg-amber-100 text-amber-700",
  };

  return (
    <DashboardShell organizationName={organization.name}>
      <div className="mx-auto max-w-5xl space-y-7">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                  statusStyles[event.status] || "bg-slate-100 text-slate-700"
                }`}
              >
                {event.status}
              </span>

              {event.category && (
                <span className="text-sm text-slate-500">{event.category}</span>
              )}
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              {event.name}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Created on {formatDate(event.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-[50%]">
            <PublishEventButton eventId={event.id} status={event.status} />
            <CancelEventButton eventId={event.id} status={event.status} />
            {event.status === "published" && (
              <CloseRegistrationButton
                eventId={event.id}
                isClosed={isRegistrationClosed}
              />
            )}

            {(event.status === "published" || event.status === "cancelled") && (
              <Link
                href={`/events/${event.slug}`}
                target="_blank"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Globe size={16} />
                View Public Page
              </Link>
            )}

            <Link
              href={`/dashboard/events/${event.id}/edit`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Pencil size={16} />
              Edit event
            </Link>
            <a
              href={`/dashboard/events/${event.id}/tickets`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Ticket size={17} />
              Manage Tickets
            </a>
            <DeleteEventButton eventId={event.id} eventName={event.name} />
            <Link
              href={`/dashboard/participants?eventId=${event.id}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Users size={16} />
              View Participants
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <InfoCard
            icon={<CalendarDays size={18} />}
            label="Starts"
            value={formatDate(event.startAt)}
          />

          <InfoCard
            icon={<Clock size={18} />}
            label="Ends"
            value={formatDate(event.endAt)}
          />

          <InfoCard
            icon={
              event.eventMode === "online" ? (
                <Globe size={18} />
              ) : (
                <MapPin size={18} />
              )
            }
            label="Location / Mode"
            value={`${event.eventMode || "offline"} · ${event.venue || "No venue added"}`}
          />

          <InfoCard
            icon={<Users size={18} />}
            label="Capacity"
            value={event.maxRegistrations ?? "Unlimited"}
          />
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Registration analytics
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Live registration statistics for this event.
              </p>
            </div>

            {event.status === "cancelled" ? (
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                Event cancelled
              </span>
            ) : isRegistrationClosed ? (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                Registration closed
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                Registration open
              </span>
            )}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Total registrations</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {totalRegistrations}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Available seats</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {availableSeats === Infinity ? "Unlimited" : availableSeats}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Capacity filled</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {registrationPercentage === null
                  ? "Unlimited"
                  : `${registrationPercentage}%`}
              </p>
            </div>
          </div>

          {registrationPercentage !== null && (
            <div className="mt-5">
              <div className="mb-2 flex justify-between text-xs font-medium text-slate-500">
                <span>Registration progress</span>
                <span>{registrationPercentage}%</span>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${registrationPercentage}%` }}
                />
              </div>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Event description
          </h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
            {event.description || "No description added yet."}
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Registration window
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Opens
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {formatDate(event.registrationStart)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Closes
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {formatDate(event.registrationEnd)}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-6">
          <h2 className="font-semibold text-indigo-950">
            Next: Customize your event
          </h2>

          <p className="mt-2 text-sm leading-6 text-indigo-800">
            Design your public landing page, add sections, customize its
            appearance, and create an engaging experience for attendees.
          </p>

          <Link
            href={`/dashboard/events/${event.id}/builder`}
            className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Pencil size={16} />
            Customize Landing Page
          </Link>
        </section>
      </div>
    </DashboardShell>
  );
}

function InfoCard({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-center gap-2 text-slate-500">
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <p className="font-semibold capitalize text-slate-900">{value}</p>
    </div>
  );
}

export default function EventDetailsPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center text-sm text-slate-500">
          Loading event details...
        </div>
      }
    >
      <EventDetailsContent params={params} />
    </Suspense>
  );
}
