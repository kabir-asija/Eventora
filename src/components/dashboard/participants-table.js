"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Search, Users, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "../ui/skelton";

export default function ParticipantsTable() {
  const [participants, setParticipants] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [eventOptions, setEventOptions] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState("");
  const [error, setError] = useState("");

  const fetchParticipants = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (selectedEvent) {
        params.set("eventId", selectedEvent);
      }

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(`/api/participants?${params.toString()}`);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load participants.");
      }

      setParticipants(data.participants || []);
      setEventOptions(data.eventOptions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, selectedEvent]);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  function exportCSV() {
    const headers = [
      "Registration ID",
      "Participant",
      "Email",
      "Phone",
      "Event",
      "Ticket",
      "Registered At",
    ];

    const escapeCSV = (value) => {
      let text = String(value ?? "");

      // Prevent spreadsheet formula injection.
      if (/^[=+\-@\t\r]/.test(text)) {
        text = `'${text}`;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = participants.map((item) => [
      item.registrationCode,
      item.participantName,
      item.email,
      item.phone,
      item.eventName,
      item.ticketName || "General",
      item.createdAt ? new Date(item.createdAt).toLocaleString() : "",
    ]);

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "eventora-participants.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total participants
            </p>
            <Users className="text-indigo-600" size={20} />
          </div>
            {loading ? (
              <Skeleton className="mt-3 h-9 w-20" />
            ) : (
              <p className="mt-3 text-3xl font-bold text-slate-900">
                {participants.length}
              </p>
            )}
          <p className="mt-1 text-xs text-slate-400">Matching registrations</p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Export registrations
            </p>
            <Download className="text-indigo-600" size={20} />
          </div>
          <button
            onClick={exportCSV}
            disabled={loading || participants.length === 0}
            className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Download CSV
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border bg-white">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">All registrations</h2>
            <p className="text-xs text-slate-500">
              Search by participant, email, registration ID or event.
            </p>
          </div>

          <div className="flex gap-2">
            <select
              value={selectedEvent}
              onChange={(event) => setSelectedEvent(event.target.value)}
              className="h-10 rounded-lg border bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">All events</option>

              {eventOptions.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name}
                </option>
              ))}
            </select>
            <div className="relative flex-1 sm:w-72">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search participants..."
                className="h-10 w-full rounded-lg border bg-white pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              onClick={fetchParticipants}
              disabled={loading}
              className="flex h-10 w-10 items-center justify-center rounded-lg border hover:bg-slate-50 disabled:opacity-50"
              aria-label="Refresh participants"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {error && (
          <div className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Participant</th>
                <th className="px-5 py-3 font-semibold">Event</th>
                <th className="px-5 py-3 font-semibold">Ticket</th>
                <th className="px-5 py-3 font-semibold">Registration ID</th>
                <th className="px-5 py-3 font-semibold">Registered</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-6">
                    <div className="space-y-4">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <div key={index} className="flex items-center gap-4">
                          <Skeleton className="h-10 w-10 rounded-full" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-40" />
                            <Skeleton className="h-3 w-56" />
                          </div>
                          <Skeleton className="hidden h-4 w-28 md:block" />
                          <Skeleton className="hidden h-4 w-24 md:block" />
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ) : participants.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <Users className="mx-auto mb-3 text-slate-300" size={30} />
                    <p className="font-medium text-slate-700">
                      No participants found
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Registrations will appear here when someone signs up.
                    </p>
                  </td>
                </tr>
              ) : (
                participants.map((participant) => (
                  <tr
                    key={participant.id}
                    className="cursor-pointer transition hover:bg-indigo-50"
                    onClick={() => {
                      if (!participant.id) {
                        console.error("Missing participant ID:", participant);
                        return;
                      }

                      window.location.href = `/dashboard/participants/${participant.id}`;
                    }}
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">
                        {participant.participantName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {participant.email}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {participant.eventName}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                        {participant.ticketName || "General"}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-600">
                      {participant.registrationCode}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">
                      {participant.createdAt
                        ? new Date(participant.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t px-5 py-3 text-xs text-slate-500">
          Showing up to 5,000 matching registrations.
        </div>
      </div>
    </div>
  );
}
