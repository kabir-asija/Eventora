import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import ParticipantDetails from "@/components/dashboard/participant-details";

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
    <Suspense fallback={<div className="p-8">Loading...</div>}>
      <ParticipantDetailsContent params={params} />
    </Suspense>
  );
}
