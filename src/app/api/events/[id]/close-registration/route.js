
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { events, organizations } from "@/lib/db/schema";

export async function PATCH(request, { params }) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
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
        { status: 404 }
      );
    }

    const [event] = await db
      .select()
      .from(events)
      .where(
        and(
          eq(events.id, id),
          eq(events.organizationId, organization.id)
        )
      )
      .limit(1);

    if (!event) {
      return NextResponse.json(
        { error: "Event not found." },
        { status: 404 }
      );
    }

    if (event.status !== "published") {
      return NextResponse.json(
        { error: "Only published events can have registration closed." },
        { status: 400 }
      );
    }

    if (
      event.registrationEnd &&
      event.registrationEnd <= new Date()
    ) {
      return NextResponse.json(
        { error: "Registration is already closed." },
        { status: 400 }
      );
    }

    const [updatedEvent] = await db
      .update(events)
      .set({
        registrationEnd: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(events.id, id),
          eq(events.organizationId, organization.id)
        )
      )
      .returning();

    return NextResponse.json({
      message: "Registration closed successfully.",
      event: updatedEvent,
    });
  } catch (error) {
    console.error("Close registration error:", error);

    return NextResponse.json(
      { error: "Could not close registration." },
      { status: 500 }
    );
  }
}
