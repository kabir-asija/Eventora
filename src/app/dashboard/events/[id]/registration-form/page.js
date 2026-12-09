import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { events, organizations } from "@/lib/db/schema";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import RegistrationFormBuilder from "@/components/events/registration-form-builder";

async function RegistrationBuilderContent({ params }) {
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

  return (
    <DashboardShell organizationName={organization.name}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <p className="text-sm font-medium text-indigo-600">
            Event registration
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Registration Form Builder
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Customize the information collected from participants for{" "}
            <span className="font-medium text-slate-700">{event.name}</span>.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <RegistrationFormBuilder eventId={event.id} />
        </div>
      </div>
    </DashboardShell>
  );
}

export default function RegistrationBuilderPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center text-sm text-slate-500">
          Loading registration form builder...
        </div>
      }
    >
      <RegistrationBuilderContent params={params} />
    </Suspense>
  );
}
