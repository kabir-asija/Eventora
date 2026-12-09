import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import ParticipantDetails from "@/components/dashboard/participant-details";
import { Skeleton } from "@/components/ui/skelton";

async function ParticipantDetailsContent({ params }) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const { id } = await params;

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Participant Details
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View registration information and submitted form answers.
          </p>
        </div>

        <ParticipantDetails participantId={id} />
      </div>
    </DashboardShell>
  );
}

export default function ParticipantDetailsPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 p-6 md:p-8">
          {/* Heading */}
          <div className="space-y-2">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>

          {/* Participant information */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Skeleton className="h-6 w-48" />

            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-5 w-40" />
                </div>
              ))}
            </div>
          </div>

          {/* Event information */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="mt-5 h-5 w-64" />
            <Skeleton className="mt-3 h-4 w-48" />
          </div>

          {/* Custom answers */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Skeleton className="h-6 w-48" />
            <div className="mt-5 space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="space-y-2">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-5 w-full max-w-md" />
                </div>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <ParticipantDetailsContent params={params} />
    </Suspense>
  );
}
