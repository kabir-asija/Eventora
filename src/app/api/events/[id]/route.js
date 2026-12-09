import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { events, organizations, registrations } from "@/lib/db/schema";

const eventSchema = z
  .object({
    name: z.string().trim().min(3).max(255),
    description: z.string().trim().max(5000).nullable().optional(),
    category: z.string().trim().max(100).nullable().optional(),
    startAt: z.string().datetime(),
    endAt: z.string().datetime(),
    venue: z.string().trim().max(1000).nullable().optional(),
    eventMode: z.enum(["offline", "online", "hybrid"]),
    organizerName: z.string().trim().max(255).nullable().optional(),
    contactEmail: z.string().email().nullable().optional(),
    maxRegistrations: z.number().int().positive().nullable().optional(),
    registrationStart: z.string().datetime().nullable().optional(),
    registrationEnd: z.string().datetime().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (new Date(data.endAt) <= new Date(data.startAt)) {
      ctx.addIssue({
        code: "custom",
        path: ["endAt"],
        message: "Event end must be after its start.",
      });
    }

    if (
      data.registrationStart &&
      data.registrationEnd &&
      new Date(data.registrationEnd) <= new Date(data.registrationStart)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["registrationEnd"],
        message: "Registration end must be after registration start.",
      });
    }
  });

export async function PATCH(request, { params }) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const body = await request.json();
    const parsed = eventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 },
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
        { status: 404 },
      );
    }

    const [existingEvent] = await db
      .select()
      .from(events)
      .where(and(eq(events.id, id), eq(events.organizationId, organization.id)))
      .limit(1);

    if (!existingEvent) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const data = parsed.data;

    if (data.maxRegistrations !== null && data.maxRegistrations !== undefined) {
      const [{ value: registrationCount }] = await db
        .select({ value: count() })
        .from(registrations)
        .where(eq(registrations.eventId, id));

      if (data.maxRegistrations < registrationCount) {
        return NextResponse.json(
          {
            error: `Capacity cannot be lower than the ${registrationCount} existing registrations.`,
          },
          { status: 400 },
        );
      }
    }

    const [updatedEvent] = await db
      .update(events)
      .set({
        name: data.name,
        description: data.description || null,
        category: data.category || null,
        startAt: new Date(data.startAt),
        endAt: new Date(data.endAt),
        venue: data.venue || null,
        eventMode: data.eventMode,
        organizerName: data.organizerName || null,
        contactEmail: data.contactEmail || null,
        maxRegistrations: data.maxRegistrations ?? null,
        registrationStart: data.registrationStart
          ? new Date(data.registrationStart)
          : null,
        registrationEnd: data.registrationEnd
          ? new Date(data.registrationEnd)
          : null,
        updatedAt: new Date(),
      })
      .where(and(eq(events.id, id), eq(events.organizationId, organization.id)))
      .returning();

    return NextResponse.json({
      message: "Event updated successfully.",
      event: updatedEvent,
    });
  } catch (error) {
    console.error("Event update error:", error);

    return NextResponse.json(
      { error: "Could not update event. Please try again." },
      { status: 500 },
    );
  }
}

export async function DELETE(request, { params }) {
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

    const [deletedEvent] = await db
      .delete(events)
      .where(and(eq(events.id, id), eq(events.organizationId, organization.id)))
      .returning({
        id: events.id,
        name: events.name,
      });

    if (!deletedEvent) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    return NextResponse.json({
      message: "Event deleted successfully.",
      event: deletedEvent,
    });
  } catch (error) {
    console.error("Event deletion error:", error);

    return NextResponse.json(
      { error: "Could not delete event." },
      { status: 500 },
    );
  }
}
