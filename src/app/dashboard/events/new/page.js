
import Link from "next/link";
import { ArrowLeft, CalendarPlus } from "lucide-react";

import EventForm from "@/components/events/event-form";

export const metadata = {
  title: "Create Event | Eventora",
  description: "Create and configure a new event.",
};

export default function NewEventPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <Link
          href="/dashboard"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
            <CalendarPlus size={24} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Create a new event
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Set up your event details. You can customize its landing page
              and registration form later.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-800">
        Your event will be saved as a draft. It won't be visible to the public
        until you publish it.
      </div>

      <EventForm />
    </div>
  );
}
