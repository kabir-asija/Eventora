
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { eq } from "drizzle-orm";
import {
  CheckCircle2,
  CalendarDays,
  Ticket,
  Mail,
  ArrowLeft,
} from "lucide-react";

import { db } from "@/lib/db";
import {
  registrations,
  events,
  ticketCategories,
} from "@/lib/db/schema";

async function ConfirmationContent({ params }) {
  const { code } = await params;

  const [result] = await db
    .select({
      registration: registrations,
      event: events,
      ticket: ticketCategories,
    })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .leftJoin(
      ticketCategories,
      eq(registrations.ticketCategoryId, ticketCategories.id)
    )
    .where(eq(registrations.registrationCode, code))
    .limit(1);

  if (!result) notFound();

  const { registration, event, ticket } = result;

  const eventDate = event.startAt
    ? new Date(event.startAt).toLocaleString("en-IN", {
        dateStyle: "long",
        timeStyle: "short",
      })
    : "To be announced";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={36} />
            </div>

            <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Registration Successful!
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              You're successfully registered for this event.
              Keep your registration ID for future reference.
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 p-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
              Your Registration ID
            </p>

            <p className="mt-2 break-all text-xl font-bold tracking-wider text-indigo-800">
              {registration.registrationCode}
            </p>
          </div>

          <div className="mt-8 space-y-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Event
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {event.name}
              </p>
            </div>

            <div className="flex items-start gap-3">
              <CalendarDays size={19} className="mt-0.5 text-indigo-600" />
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Event date
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {eventDate}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Ticket size={19} className="mt-0.5 text-indigo-600" />
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Ticket category
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {ticket?.name || "General Registration"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail size={19} className="mt-0.5 text-indigo-600" />
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Confirmation email
                </p>
                <p className="mt-1 break-all text-sm text-slate-500">
                  {registration.email}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6 text-center">
            <Link
              href={`/events/${event.slug}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <ArrowLeft size={16} />
              Back to event
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Powered by Eventora
        </p>
      </div>
    </main>
  );
}

export default function ConfirmationPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
          Loading confirmation...
        </div>
      }
    >
      <ConfirmationContent params={params} />
    </Suspense>
  );
}
