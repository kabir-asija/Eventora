
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { events, organizations } from "@/lib/db/schema";

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (!["published", "draft"].includes(body.status)) {
      return NextResponse.json(
        { error: "Invalid event status." },
        { status: 400 }
      );
    }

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

    if (event.status === "cancelled") {
      return NextResponse.json(
        { error: "Cancelled events cannot be published." },
        { status: 400 }
      );
    }

    const [updatedEvent] = await db
      .update(events)
      .set({
        status: body.status,
        publishedAt:
          body.status === "published"
            ? event.publishedAt || new Date()
            : null,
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
      message:
        body.status === "published"
          ? "Event published successfully."
          : "Event unpublished successfully.",
      event: updatedEvent,
    });
  } catch (error) {
    console.error("Event publishing error:", error);

    return NextResponse.json(
      { error: "Could not update event status." },
      { status: 500 }
    );
  }
}
