import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Ticket, Users, Package, ArrowRight, CalendarDays } from "lucide-react";

import { db } from "@/lib/db";
import { organizations, events, ticketCategories } from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { Suspense } from "react";

async function TicketsContent() {
  const { userId } = await auth();

  if (!userId) redirect("/");

  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.clerkUserId, userId))
    .limit(1);

  if (!organization) redirect("/onboarding");

  const tickets = await db
    .select({
      id: ticketCategories.id,
      name: ticketCategories.name,
      quantity: ticketCategories.quantity,
      soldCount: ticketCategories.soldCount,
      eventId: events.id,
      eventName: events.name,
      eventStatus: events.status,
      eventStartAt: events.startAt,
    })
    .from(ticketCategories)
    .innerJoin(events, eq(ticketCategories.eventId, events.id))
    .where(eq(events.organizationId, organization.id))
    .orderBy(desc(events.createdAt));

  const totalCategories = tickets.length;

  const totalCapacity = tickets.reduce(
    (total, ticket) => total + ticket.quantity,
    0,
  );

  const totalSold = tickets.reduce(
    (total, ticket) => total + ticket.soldCount,
    0,
  );

  const remaining = Math.max(0, totalCapacity - totalSold);

  function formatDate(value) {
    if (!value) return "Date not set";

    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeZone: "Asia/Kolkata",
    }).format(new Date(value));
  }

  return (
    <DashboardShell organizationName={organization.name}>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tickets
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor ticket categories and availability across your events.
          </p>
        </div>

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Ticket categories"
            value={totalCategories}
            icon={<Ticket size={20} />}
          />

          <StatCard
            label="Total capacity"
            value={totalCapacity}
            icon={<Package size={20} />}
          />

          <StatCard
            label="Tickets sold"
            value={totalSold}
            icon={<Users size={20} />}
            color="text-emerald-600"
          />

          <StatCard
            label="Remaining tickets"
            value={remaining}
            icon={<Ticket size={20} />}
            color="text-indigo-600"
          />
        </div>

        {/* Ticket list */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="font-semibold text-slate-900">
              All ticket categories
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Ticket inventory for your events.
            </p>
          </div>

          {tickets.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Ticket size={38} className="mx-auto text-slate-400" />
              <h3 className="mt-4 font-semibold text-slate-900">
                No ticket categories yet
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Create an event and add ticket categories to see them here.
              </p>
              <Link
                href="/dashboard/events"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                View events
                <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Ticket category</th>
                    <th className="px-6 py-4">Event</th>
                    <th className="px-6 py-4">Capacity</th>
                    <th className="px-6 py-4">Sold</th>
                    <th className="px-6 py-4">Remaining</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {tickets.map((ticket) => {
                    const available = Math.max(
                      0,
                      ticket.quantity - ticket.soldCount,
                    );

                    const percentage =
                      ticket.quantity > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (ticket.soldCount / ticket.quantity) * 100,
                            ),
                          )
                        : 0;

                    return (
                      <tr key={ticket.id} className="hover:bg-slate-50">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-900">
                            {ticket.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {percentage}% sold
                          </p>
                          <div className="mt-2 h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <p className="font-medium text-slate-800">
                            {ticket.eventName}
                          </p>
                          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                            <CalendarDays size={13} />
                            {formatDate(ticket.eventStartAt)}
                          </p>
                        </td>

                        <td className="px-6 py-4 text-slate-700">
                          {ticket.quantity}
                        </td>

                        <td className="px-6 py-4 font-medium text-slate-700">
                          {ticket.soldCount}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`font-semibold ${
                              available === 0
                                ? "text-red-600"
                                : "text-emerald-600"
                            }`}
                          >
                            {available}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <Link
                            href={`/dashboard/events/${ticket.eventId}/tickets`}
                            className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700"
                          >
                            Manage
                            <ArrowRight size={14} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
      <p className="mt-3 text-3xl font-bold text-slate-900">
        {value.toLocaleString("en-IN")}
      </p>
    </div>
  );
}

export default function TicketsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 p-8">
          <div className="h-8 w-40 animate-pulse rounded-md bg-slate-200" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-xl bg-slate-200"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-xl bg-slate-200" />
        </div>
      }
    >
      <TicketsContent />
    </Suspense>
  );
}
