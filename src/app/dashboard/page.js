import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { and, count, desc, eq } from "drizzle-orm";
import {
  CalendarDays,
  Users,
  Ticket,
  TrendingUp,
  Plus,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";

import { db } from "@/lib/db";
import { organizations, events, registrations } from "@/lib/db/schema";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { Card, CardContent } from "@/components/ui/card";

async function DashboardContent() {
  const { userId } = await auth();

  if (!userId) redirect("/");

  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.clerkUserId, userId))
    .limit(1);

  if (!organization) redirect("/onboarding");

  // Total events
  const [eventStats] = await db
    .select({ total: count() })
    .from(events)
    .where(eq(events.organizationId, organization.id));

  // Published events
  const [publishedStats] = await db
    .select({ total: count() })
    .from(events)
    .where(
      and(
        eq(events.organizationId, organization.id),
        eq(events.status, "published"),
      ),
    );

  // Total registrations belonging to this organization
  const [registrationStats] = await db
    .select({ total: count() })
    .from(registrations)
    .innerJoin(events, eq(registrations.eventId, events.id))
    .where(eq(events.organizationId, organization.id));

  // Latest five events
  const recentEvents = await db
    .select({
      id: events.id,
      name: events.name,
      status: events.status,
      startAt: events.startAt,
      venue: events.venue,
    })
    .from(events)
    .where(eq(events.organizationId, organization.id))
    .orderBy(desc(events.createdAt))
    .limit(5);

  const stats = [
    {
      title: "Total Events",
      value: eventStats.total,
      description: "Events created so far",
      icon: CalendarDays,
    },
    {
      title: "Registrations",
      value: registrationStats.total,
      description: "Total participants",
      icon: Users,
    },
    {
      title: "Published Events",
      value: publishedStats.total,
      description: "Currently live",
      icon: Ticket,
    },
    {
      title: "Registration Growth",
      value: "—",
      description: "Analytics coming soon",
      icon: TrendingUp,
    },
  ];

  return (
    <DashboardShell organizationName={organization.name}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-indigo-600">Overview</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Welcome back!
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Here's what's happening with your organization.
          </p>
        </div>

        <Link
          href="/dashboard/events/new"
          className="inline-flex h-9 items-center justify-center rounded-md bg-indigo-600 px-4 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          <Plus size={18} className="mr-2" />
          Create Event
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <Card key={stat.title} className="border-slate-200 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {stat.title}
                  </p>
                  <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                    <Icon size={19} />
                  </div>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <Card className="border-slate-200 shadow-sm xl:col-span-2">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Recent Events</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Your latest event activity.
                </p>
              </div>

              <Link
                href="/dashboard/events"
                className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                View all <ArrowUpRight size={16} />
              </Link>
            </div>

            {recentEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="rounded-2xl bg-slate-100 p-4 text-slate-500">
                  <CalendarDays size={30} />
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">
                  No events yet
                </h3>
                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  Your events will appear here once you create your first one.
                </p>
                <Link
                  href="/dashboard/events/new"
                  className="inline-flex h-9 items-center justify-center rounded-md bg-indigo-600 px-4 text-sm font-medium text-white transition hover:bg-indigo-700"
                >
                  <Plus size={18} className="mr-2" />
                  Create your first Event
                </Link>
              </div>
            ) : (
              <div className="mt-5 divide-y">
                {recentEvents.map((event) => (
                  <Link
                    key={event.id}
                    href={`/dashboard/events/${event.id}`}
                    className="flex flex-col justify-between gap-3 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:px-2"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{event.name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {event.startAt
                          ? new Date(event.startAt).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "Date not set"}
                        {event.venue ? ` · ${event.venue}` : ""}
                      </p>
                    </div>

                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                        event.status === "published"
                          ? "bg-green-50 text-green-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {event.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold">Getting Started</h2>
            <p className="mt-1 text-sm text-slate-500">
              Set up your first event in a few steps.
            </p>

            <div className="mt-6 space-y-5">
              {[
                "Create your event",
                "Customize the landing page",
                "Add registration fields",
                "Publish and share",
              ].map((item, index) => (
                <div key={item} className="flex items-center gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600">
                    {index + 1}
                  </div>
                  <p className="text-sm text-slate-700">{item}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500">Loading dashboard...</div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
