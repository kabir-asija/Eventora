import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { events, organizations } from "@/lib/db/schema";

export async function PATCH(request, { params }) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await params;

    const [organization] = await db
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.clerkUserId, userId))
      .limit(1);

    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found." },
        { status: 404 },
      );
    }

    const [event] = await db
      .select()
      .from(events)
      .where(and(eq(events.id, id), eq(events.organizationId, organization.id)))
      .limit(1);

    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    if (event.status === "cancelled") {
      return NextResponse.json(
        { error: "This event is already cancelled." },
        { status: 400 },
      );
    }

    const [updatedEvent] = await db
      .update(events)
      .set({
        status: "cancelled",
        registrationEnd: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(events.id, id), eq(events.organizationId, organization.id)))
      .returning();

    return NextResponse.json({
      message: "Event cancelled successfully.",
      event: updatedEvent,
    });
  } catch (error) {
    console.error("Event cancellation error:", error);

    return NextResponse.json(
      { error: "Could not cancel event." },
      { status: 500 },
    );
  }
}
