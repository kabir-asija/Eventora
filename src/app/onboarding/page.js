
import { Suspense } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { organizations } from "@/lib/db/schema";
import OrganizationForm from "@/components/auth/organization-form";

async function OnboardingContent() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.clerkUserId, userId))
    .limit(1);

  if (organization) {
    redirect("/dashboard");
  }

  const user = await currentUser();

  const email =
    user?.emailAddresses?.find(
      (item) => item.id === user.primaryEmailAddressId
    )?.emailAddress || "";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Set up your organization
          </h1>
          <p className="mt-2 text-slate-600">
            Tell us a little about your organization to get started.
          </p>
        </div>

        <OrganizationForm defaultEmail={email} />
      </div>
    </main>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading onboarding...
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
