"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Loader2, MapPin } from "lucide-react";
import Link from "next/link";

function toLocalDateTime(value) {
  if (!value) return "";

  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function EventForm({ event = null }) {
  const isEditing = Boolean(event?.id);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    if (loading) return;

    const formData = new FormData(e.currentTarget);

    const getValue = (name) => {
      const value = formData.get(name)?.toString().trim();
      return value || null;
    };

    const toISOString = (value) =>
      value ? new Date(value).toISOString() : null;

    const startAt = getValue("startAt");
    const endAt = getValue("endAt");
    const registrationStart = getValue("registrationStart");
    const registrationEnd = getValue("registrationEnd");
    const capacity = getValue("maxRegistrations");

    const payload = {
      name: getValue("name"),
      description: getValue("description"),
      category: getValue("category"),
      startAt: toISOString(startAt),
      endAt: toISOString(endAt),
      venue: getValue("venue"),
      eventMode: getValue("eventMode"),
      organizerName: getValue("organizerName"),
      contactEmail: getValue("contactEmail"),
      maxRegistrations: capacity ? Number(capacity) : null,
      registrationStart: toISOString(registrationStart),
      registrationEnd: toISOString(registrationEnd),
    };

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        isEditing ? `/api/events/${event.id}` : "/api/events",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create event.");
      }

      router.push(isEditing ? `/dashboard/events/${event.id}` : "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const fieldClass =
    "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10";

  const labelClass = "mb-2 block text-sm font-medium text-slate-700";

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <CalendarDays size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Basic information
            </h2>
            <p className="text-sm text-slate-500">
              Give your event a name and description.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className={labelClass}>Event name *</label>
            <input
              name="name"
              required
              minLength={3}
              defaultValue={event?.name ?? ""}
              maxLength={255}
              placeholder="e.g. Annual Tech Conference 2027"
              className={fieldClass}
            />
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              name="description"
              rows={5}
              maxLength={5000}
              defaultValue={event?.description ?? ""}
              placeholder="Tell people what your event is about..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          <div>
            <label className={labelClass}>Category</label>
            <select
              name="category"
              defaultValue={event?.category ?? ""}
              className={fieldClass}
            >
              <option value="">Select a category</option>
              <option value="Technology">Technology</option>
              <option value="Business">Business</option>
              <option value="Education">Education</option>
              <option value="Music">Music</option>
              <option value="Sports">Sports</option>
              <option value="Workshop">Workshop</option>
              <option value="Conference">Conference</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <MapPin size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Date and location
            </h2>
            <p className="text-sm text-slate-500">
              When and where will your event happen?
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Start date and time *</label>
            <input
              name="startAt"
              type="datetime-local"
              defaultValue={toLocalDateTime(event?.startAt)}
              required
              className={fieldClass}
            />
          </div>

          <div>
            <label className={labelClass}>End date and time *</label>
            <input
              name="endAt"
              type="datetime-local"
              required
              className={fieldClass}
              defaultValue={toLocalDateTime(event?.endAt)}
            />
          </div>

          <div>
            <label className={labelClass}>Event mode *</label>
            <select
              name="eventMode"
              defaultValue={event?.eventMode ?? "offline"}
              className={fieldClass}
            >
              <option value="offline">In person</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Venue / Location</label>
            <input
              name="venue"
              defaultValue={event?.venue ?? ""}
              maxLength={1000}
              placeholder="e.g. Convention Centre, Mumbai"
              className={fieldClass}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900">
          Registration settings
        </h2>
        <p className="mb-6 mt-1 text-sm text-slate-500">
          Configure when people can register and how many can attend.
        </p>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Maximum registrations</label>
            <input
              name="maxRegistrations"
              type="number"
              defaultValue={event?.maxRegistrations ?? ""}
              min="1"
              step="1"
              placeholder="Unlimited"
              className={fieldClass}
            />
          </div>

          <div>
            <label className={labelClass}>Registration opens</label>
            <input
              name="registrationStart"
              type="datetime-local"
              defaultValue={toLocalDateTime(event?.registrationStart)}
              className={fieldClass}
            />
          </div>

          <div>
            <label className={labelClass}>Registration closes</label>
            <input
              name="registrationEnd"
              type="datetime-local"
              defaultValue={toLocalDateTime(event?.registrationEnd)}
              className={fieldClass}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900">
          Organizer details
        </h2>
        <p className="mb-6 mt-1 text-sm text-slate-500">
          Let attendees know who is organizing the event.
        </p>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Organizer name</label>
            <input
              name="organizerName"
              maxLength={255}
              defaultValue={event?.organizerName ?? ""}
              placeholder="Your organization"
              className={fieldClass}
            />
          </div>

          <div>
            <label className={labelClass}>Contact email</label>
            <input
              name="contactEmail"
              type="email"
              defaultValue={event?.contactEmail ?? ""}
              placeholder="events@example.com"
              className={fieldClass}
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row">
        <Link
          href={isEditing ? `/dashboard/events/${event.id}` : "/dashboard"}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Cancel
        </Link>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && <Loader2 size={17} className="animate-spin" />}
          {loading
            ? isEditing
              ? "Saving changes..."
              : "Creating event..."
            : isEditing
              ? "Save changes"
              : "Create draft event"}
        </button>
      </div>
    </form>
  );
}
