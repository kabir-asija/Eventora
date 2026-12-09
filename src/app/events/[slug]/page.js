import { Suspense } from "react";
import { notFound } from "next/navigation";
import { eq, asc, or, and } from "drizzle-orm";
import {
  CalendarDays,
  Clock,
  MapPin,
  Globe,
  Mail,
  User,
  Ban,
} from "lucide-react";

import { db } from "@/lib/db";
import {
  events,
  eventSections,
  registrationFields,
  ticketCategories,
} from "@/lib/db/schema";
import RegistrationForm from "@/components/events/registration-form";

async function PublicEventContent({ params }) {
  const { slug } = await params;

  const [event] = await db
    .select()
    .from(events)
    .where(
      and(
        eq(events.slug, slug),
        or(eq(events.status, "published"), eq(events.status, "cancelled")),
      ),
    )
    .limit(1);

  if (!event) notFound();

  const isCancelled = event.status === "cancelled";

  const sections = await db
    .select()
    .from(eventSections)
    .where(eq(eventSections.eventId, event.id))
    .orderBy(asc(eventSections.sortOrder));

  const fields = isCancelled
    ? []
    : await db
        .select()
        .from(registrationFields)
        .where(eq(registrationFields.eventId, event.id))
        .orderBy(asc(registrationFields.sortOrder));

  const tickets = isCancelled
    ? []
    : await db
        .select()
        .from(ticketCategories)
        .where(eq(ticketCategories.eventId, event.id));

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN", {
          dateStyle: "long",
          timeStyle: "short",
        })
      : "To be announced";

  return (
    <main className="min-h-screen bg-white">
      <nav className="border-b border-slate-100">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <span className="text-xl font-bold tracking-tight text-indigo-600">
            Eventora
          </span>

          {!isCancelled && (
            <a
              href="#register"
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Register now
            </a>
          )}
        </div>
      </nav>

      <section className="bg-indigo-700 text-white">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-28">
          <span className="inline-flex rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-100">
            {event.category || "Featured Event"}
          </span>

          <h1 className="mt-6 max-w-4xl text-4xl font-bold tracking-tight sm:text-6xl">
            {event.name}
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-indigo-100 sm:text-lg">
            {event.description || "Join us for this exciting event."}
          </p>

          <div className="mt-9 flex flex-wrap gap-6 text-sm text-indigo-100">
            <div className="flex items-center gap-2">
              <CalendarDays size={18} />
              {formatDate(event.startAt)}
            </div>

            <div className="flex items-center gap-2">
              {event.eventMode === "online" ? (
                <Globe size={18} />
              ) : (
                <MapPin size={18} />
              )}
              {event.venue || event.eventMode || "Location to be announced"}
            </div>
          </div>

          {!isCancelled && (
            <a
              href="#register"
              className="mt-10 inline-flex rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
            >
              Get your ticket
            </a>
          )}
        </div>
      </section>

      {isCancelled && (
        <section className="border-b border-red-200 bg-red-50 px-5 py-10">
          <div className="mx-auto flex max-w-4xl items-start gap-4">
            <div className="rounded-full bg-red-100 p-3 text-red-600">
              <Ban size={24} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-red-800">
                This event has been cancelled
              </h2>
              <p className="mt-2 text-sm leading-6 text-red-700">
                We apologize for the inconvenience. This event will no longer
                take place, and new registrations are closed.
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-6xl gap-5 px-5 py-12 sm:grid-cols-3">
        <InfoCard
          icon={<CalendarDays size={20} />}
          label="Event starts"
          value={formatDate(event.startAt)}
        />

        <InfoCard
          icon={<Clock size={20} />}
          label="Event ends"
          value={formatDate(event.endAt)}
        />

        <InfoCard
          icon={<MapPin size={20} />}
          label="Location"
          value={event.venue || "To be announced"}
        />
      </section>

      <div className="mx-auto max-w-4xl space-y-16 px-5 py-12">
        {sections.map((section) => (
          <section key={section.id} id={section.type}>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              {section.type}
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {section.title}
            </h2>

            <div className="mt-5 whitespace-pre-wrap text-base leading-8 text-slate-600">
              {section.content?.description || "More information coming soon."}
            </div>
          </section>
        ))}
      </div>

      <section className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto max-w-4xl px-5 py-12">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
              <User size={21} />
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Organized by
              </p>
              <p className="font-semibold text-slate-900">
                {event.organizerName || "Event Organizer"}
              </p>
            </div>
          </div>

          {event.contactEmail && (
            <a
              href={`mailto:${event.contactEmail}`}
              className="mt-5 inline-flex items-center gap-2 text-sm text-indigo-600 hover:underline"
            >
              <Mail size={16} />
              {event.contactEmail}
            </a>
          )}
        </div>
      </section>

      {!isCancelled && (
        <section id="register" className="bg-indigo-950 px-5 py-16 text-white">
          <div className="mx-auto max-w-2xl">
            <div className="text-center">
              <h2 className="text-3xl font-bold">Ready to join us?</h2>

              <p className="mt-3 text-sm text-indigo-200">
                Complete the form below to reserve your spot.
              </p>
            </div>

            <div className="mt-10 rounded-2xl bg-white p-6 text-slate-900 shadow-xl sm:p-8">
              <RegistrationForm
                eventId={event.id}
                fields={fields}
                tickets={tickets}
              />
            </div>
          </div>
        </section>
      )}

      <footer className="border-t border-slate-800 bg-indigo-950 px-5 py-6 text-center text-xs text-indigo-300">
        Powered by Eventora
      </footer>
    </main>
  );
}

function andStatusFilter(slug) {
  return inArray(events.status, ["published", "cancelled"])
    ? eq(events.slug, slug)
    : eq(events.slug, slug);
}

function InfoCard({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-2 text-indigo-600">
        {icon}
        <span className="text-sm font-medium text-slate-500">{label}</span>
      </div>

      <p className="mt-3 text-sm font-semibold leading-6 text-slate-900">
        {value}
      </p>
    </div>
  );
}

export default function PublicEventPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
          Loading event...
        </div>
      }
    >
      <PublicEventContent params={params} />
    </Suspense>
  );
}
