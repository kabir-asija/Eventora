
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import {
  organizations,
  events,
  eventSections,
} from "@/lib/db/schema";

const sectionSchema = z.object({
  type: z.enum([
    "about",
    "schedule",
    "speakers",
    "sponsors",
    "venue",
    "faqs",
    "contact",
  ]),
  title: z.string().trim().min(1).max(255),
  content: z.record(z.string(), z.unknown()).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

async function getOwnedEvent(eventId) {
  const { userId } = await auth();

  if (!userId) return null;

  const [organization] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.clerkUserId, userId))
    .limit(1);

  if (!organization) return null;

  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(
      and(
        eq(events.id, eventId),
        eq(events.organizationId, organization.id)
      )
    )
    .limit(1);

  return event || null;
}

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const event = await getOwnedEvent(id);

    if (!event) {
      return NextResponse.json(
        { error: "Event not found or unauthorized." },
        { status: 404 }
      );
    }

    const sections = await db
      .select()
      .from(eventSections)
      .where(eq(eventSections.eventId, event.id))
      .orderBy(asc(eventSections.sortOrder));

    return NextResponse.json({ sections });
  } catch (error) {
    console.error("Fetch sections error:", error);

    return NextResponse.json(
      { error: "Could not fetch event sections." },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const event = await getOwnedEvent(id);

    if (!event) {
      return NextResponse.json(
        { error: "Event not found or unauthorized." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = sectionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const [section] = await db
      .insert(eventSections)
      .values({
        eventId: event.id,
        type: parsed.data.type,
        title: parsed.data.title,
        content: parsed.data.content || {},
        sortOrder: parsed.data.sortOrder ?? 0,
      })
      .returning();

    return NextResponse.json(
      { message: "Section created successfully.", section },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create section error:", error);

    return NextResponse.json(
      { error: "Could not create section." },
      { status: 500 }
    );
  }
}



export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const event = await getOwnedEvent(id);

    if (!event) {
      return NextResponse.json(
        { error: "Event not found or unauthorized." },
        { status: 404 }
      );
    }

    const body = await request.json();

    const updateSchema = z.object({
      sectionId: z.string().uuid(),
      title: z.string().trim().min(1).max(255),
      content: z.record(z.string(), z.unknown()),
      sortOrder: z.number().int().min(0),
    });

    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const [section] = await db
      .update(eventSections)
      .set({
        title: parsed.data.title,
        content: parsed.data.content,
        sortOrder: parsed.data.sortOrder,
      })
      .where(
        and(
          eq(eventSections.id, parsed.data.sectionId),
          eq(eventSections.eventId, event.id)
        )
      )
      .returning();

    if (!section) {
      return NextResponse.json(
        { error: "Section not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Section updated successfully.",
      section,
    });
  } catch (error) {
    console.error("Update section error:", error);

    return NextResponse.json(
      { error: "Could not update section." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const event = await getOwnedEvent(id);

    if (!event) {
      return NextResponse.json(
        { error: "Event not found or unauthorized." },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const sectionId = searchParams.get("sectionId");

    if (!sectionId || !z.string().uuid().safeParse(sectionId).success) {
      return NextResponse.json(
        { error: "A valid section ID is required." },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .delete(eventSections)
      .where(
        and(
          eq(eventSections.id, sectionId),
          eq(eventSections.eventId, event.id)
        )
      )
      .returning({ id: eventSections.id });

    if (!deleted) {
      return NextResponse.json(
        { error: "Section not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Section deleted successfully.",
    });
  } catch (error) {
    console.error("Delete section error:", error);

    return NextResponse.json(
      { error: "Could not delete section." },
      { status: 500 }
    );
  }
}
