"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Mail,
  Phone,
  Ticket,
  User,
  Hash,
  MapPin,
  ClipboardList,
} from "lucide-react";
import { Skeleton } from "../ui/skelton";

export default function ParticipantDetails({ participantId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDetails() {
      try {
        const response = await fetch(`/api/participants/${participantId}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not load registration.");
        }

        setData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    if (participantId) {
      fetchDetails();
    } else {
      setError("Participant ID is missing.");
      setLoading(false);
    }
  }, [participantId]);

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Registration header */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-3 h-8 w-56" />
          <Skeleton className="mt-3 h-4 w-40" />
        </div>

        {/* Participant and event information */}
        <div className="grid gap-5 lg:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <Skeleton className="mb-6 h-5 w-48" />

              <div className="space-y-6">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="flex gap-3">
                    <Skeleton className="h-5 w-5 rounded" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-4 w-40" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Custom answers */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <Skeleton className="mb-6 h-5 w-48" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="rounded-lg bg-slate-50 p-4">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="mt-3 h-4 w-40" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center">
        <p className="text-red-600">{error || "Registration not found."}</p>
        <Link
          href="/dashboard/participants"
          className="mt-4 inline-block text-sm font-semibold text-indigo-600"
        >
          Back to participants
        </Link>
      </div>
    );
  }

  const { registration, answers = [] } = data;

  function formatValue(value) {
    if (value === null || value === undefined || value === "") return "—";
    if (Array.isArray(value)) return value.join(", ");
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  }

  function formatDate(value) {
    return value
      ? new Date(value).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "—";
  }

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/participants"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft size={17} />
        Back to participants
      </Link>

      <div className="rounded-xl border bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-slate-500">Registration details</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {registration.participantName}
            </h1>
            <p className="mt-1 font-mono text-sm text-indigo-600">
              {registration.registrationCode}
            </p>
          </div>
          <span className="w-fit rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
            Registered
          </span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-6">
          <h2 className="mb-5 font-semibold text-slate-900">
            Participant information
          </h2>
          <div className="space-y-5">
            <Info
              icon={<User size={18} />}
              label="Full name"
              value={registration.participantName}
            />
            <Info
              icon={<Mail size={18} />}
              label="Email address"
              value={registration.email}
            />
            <Info
              icon={<Phone size={18} />}
              label="Phone number"
              value={registration.phone || "Not provided"}
            />
            <Info
              icon={<Hash size={18} />}
              label="Registration ID"
              value={registration.registrationCode}
            />
            <Info
              icon={<CalendarDays size={18} />}
              label="Registered on"
              value={formatDate(registration.createdAt)}
            />
          </div>
        </div>

        <div className="rounded-xl border bg-white p-6">
          <h2 className="mb-5 font-semibold text-slate-900">
            Event information
          </h2>
          <div className="space-y-5">
            <Info
              icon={<ClipboardList size={18} />}
              label="Event"
              value={registration.eventName}
            />
            <Info
              icon={<Ticket size={18} />}
              label="Ticket category"
              value={registration.ticketName || "General"}
            />
            <Info
              icon={<CalendarDays size={18} />}
              label="Event date"
              value={formatDate(registration.eventStartAt)}
            />
            <Info
              icon={<MapPin size={18} />}
              label="Venue"
              value={registration.eventVenue || "Not specified"}
            />
          </div>

          <Link
            href={`/events/${registration.eventSlug}`}
            target="_blank"
            className="mt-6 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View public event page →
          </Link>
        </div>
      </div>

      <div className="rounded-xl border bg-white p-6">
        <h2 className="mb-5 font-semibold text-slate-900">
          Custom form answers
        </h2>

        {answers.length === 0 ? (
          <p className="text-sm text-slate-500">
            No custom form answers were submitted.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {answers.map((answer, index) => (
              <div key={index} className="rounded-lg bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  {answer.label}
                </p>
                <p className="mt-2 break-words text-sm font-semibold text-slate-900">
                  {formatValue(answer.value)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Info({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-indigo-600">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-slate-900">
          {value}
        </p>
      </div>
    </div>
  );
}
