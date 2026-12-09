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

  const appearance = {
    primaryColor: "#4f46e5",
    backgroundColor: "#ffffff",
    textColor: "#0f172a",
    fontFamily: "Inter",
    template: "modern",
    ...(event.landingPageSettings || {}),
  };

  const templateClasses = {
    modern: "rounded-none",
    classic: "font-serif",
    minimal: "rounded-2xl",
  };

  const templateClass =
    templateClasses[appearance.template] || templateClasses.modern;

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

  const primaryButtonStyle = {
    backgroundColor: appearance.primaryColor,
  };

  const accentTextStyle = {
    color: appearance.primaryColor,
  };

  return (
    <main
      className="min-h-screen"
      style={{
        backgroundColor: appearance.backgroundColor,
        color: appearance.textColor,
        fontFamily: appearance.fontFamily,
        "--event-primary": appearance.primaryColor,
      }}
    >
      {/* Navigation */}
      <nav className="border-b border-slate-200">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <span
            className="text-xl font-bold tracking-tight"
            style={accentTextStyle}
          >
            Eventora
          </span>

          {!isCancelled && (
            <a
              href="#register"
              className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              style={primaryButtonStyle}
            >
              Register now
            </a>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section
        className={`text-white ${templateClass}`}
        style={{ backgroundColor: appearance.primaryColor }}
      >
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-28">
          <span className="inline-flex rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white/90">
            {event.category || "Featured Event"}
          </span>

          <h1 className="mt-6 max-w-4xl text-4xl font-bold tracking-tight sm:text-6xl">
            {event.name}
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-white/85 sm:text-lg">
            {event.description || "Join us for this exciting event."}
          </p>

          <div className="mt-9 flex flex-wrap gap-6 text-sm text-white/90">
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
              className="mt-10 inline-flex rounded-xl bg-white px-7 py-3.5 text-sm font-bold shadow-lg transition hover:bg-slate-100"
              style={accentTextStyle}
            >
              Get your ticket
            </a>
          )}
        </div>
      </section>

      {/* Cancellation notice */}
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

      {/* Event information */}
      <section className="mx-auto grid max-w-6xl gap-5 px-5 py-12 sm:grid-cols-3">
        <InfoCard
          icon={<CalendarDays size={20} />}
          label="Event starts"
          value={formatDate(event.startAt)}
          appearance={appearance}
        />

        <InfoCard
          icon={<Clock size={20} />}
          label="Event ends"
          value={formatDate(event.endAt)}
          appearance={appearance}
        />

        <InfoCard
          icon={<MapPin size={20} />}
          label="Location"
          value={event.venue || "To be announced"}
          appearance={appearance}
        />
      </section>

      {/* Custom landing page sections */}
      <div className="mx-auto max-w-4xl space-y-16 px-5 py-12">
        {sections.map((section) => (
          <section key={section.id} id={section.type}>
            <p
              className="text-xs font-bold uppercase tracking-widest"
              style={accentTextStyle}
            >
              {section.type}
            </p>

            <h2
              className="mt-3 text-3xl font-bold tracking-tight"
              style={{ color: appearance.textColor }}
            >
              {section.title}
            </h2>

            <div
              className="mt-5 whitespace-pre-wrap text-base leading-8"
              style={{ color: appearance.textColor }}
            >
              {section.content?.description || "More information coming soon."}
            </div>
          </section>
        ))}
      </div>

      {/* Organizer */}
      <section className="border-t border-slate-200">
        <div className="mx-auto max-w-4xl px-5 py-12">
          <div className="flex items-center gap-3">
            <div
              className="flex size-11 items-center justify-center rounded-full"
              style={{
                backgroundColor: `${appearance.primaryColor}20`,
                ...accentTextStyle,
              }}
            >
              <User size={21} />
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Organized by
              </p>
              <p
                className="font-semibold"
                style={{ color: appearance.textColor }}
              >
                {event.organizerName || "Event Organizer"}
              </p>
            </div>
          </div>

          {event.contactEmail && (
            <a
              href={`mailto:${event.contactEmail}`}
              className="mt-5 inline-flex items-center gap-2 text-sm hover:underline"
              style={accentTextStyle}
            >
              <Mail size={16} />
              {event.contactEmail}
            </a>
          )}
        </div>
      </section>

      {/* Registration */}
      {!isCancelled && (
        <section
          id="register"
          className="px-5 py-16"
          style={{
            backgroundColor: appearance.primaryColor,
            color: "#ffffff",
          }}
        >
          <div className="mx-auto max-w-2xl">
            <div className="text-center">
              <h2 className="text-3xl font-bold">Ready to join us?</h2>

              <p className="mt-3 text-sm text-white/80">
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

      {/* Footer */}
      <footer
        className="border-t px-5 py-6 text-center text-xs text-white/80"
        style={{
          backgroundColor: appearance.primaryColor,
          borderColor: "rgba(255,255,255,0.15)",
        }}
      >
        Powered by Eventora
      </footer>
    </main>
  );
}

function InfoCard({ icon, label, value, appearance }) {
  return (
    <div
      className="rounded-xl border p-5"
      style={{
        borderColor: `${appearance.primaryColor}30`,
        backgroundColor: appearance.backgroundColor,
      }}
    >
      <div className="flex items-center gap-2">
        <span style={{ color: appearance.primaryColor }}>{icon}</span>
        <span className="text-sm font-medium text-slate-500">{label}</span>
      </div>

      <p
        className="mt-3 text-sm font-semibold leading-6"
        style={{ color: appearance.textColor }}
      >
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
