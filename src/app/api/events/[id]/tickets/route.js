import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { organizations, events, ticketCategories } from "@/lib/db/schema";

const ticketSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    quantity: z.number().int().positive(),
    registrationStart: z.string().datetime().nullable().optional(),
    registrationEnd: z.string().datetime().nullable().optional(),
  })
  .superRefine((data, ctx) => {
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

async function getOwnedEvent(eventId) {
  const { userId } = await auth();

  if (!userId) {
    return { error: "Unauthorized", status: 401 };
  }

  const [organization] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.clerkUserId, userId))
    .limit(1);

  if (!organization) {
    return { error: "Organization not found.", status: 404 };
  }

  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(
      and(eq(events.id, eventId), eq(events.organizationId, organization.id)),
    )
    .limit(1);

  if (!event) {
    return { error: "Event not found.", status: 404 };
  }

  return { event };
}

// GET: Fetch ticket categories
export async function GET(request, { params }) {
  try {
    const { id: eventId } = await params;

    const result = await getOwnedEvent(eventId);

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    const tickets = await db
      .select()
      .from(ticketCategories)
      .where(eq(ticketCategories.eventId, eventId));

    return NextResponse.json({ tickets });
  } catch (error) {
    console.error("Fetch tickets error:", error);

    return NextResponse.json(
      { error: "Could not fetch ticket categories." },
      { status: 500 },
    );
  }
}

// POST: Create a ticket category
export async function POST(request, { params }) {
  try {
    const { id: eventId } = await params;

    const result = await getOwnedEvent(eventId);

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    const body = await request.json();
    const parsed = ticketSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 },
      );
    }

    const data = parsed.data;

    const [ticket] = await db
      .insert(ticketCategories)
      .values({
        eventId,
        name: data.name,
        quantity: data.quantity,
        registrationStart: data.registrationStart
          ? new Date(data.registrationStart)
          : null,
        registrationEnd: data.registrationEnd
          ? new Date(data.registrationEnd)
          : null,
      })
      .returning();

    return NextResponse.json(
      { message: "Ticket category created.", ticket },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create ticket error:", error);

    return NextResponse.json(
      { error: "Could not create ticket category." },
      { status: 500 },
    );
  }
}

// PATCH: Update a ticket category
export async function PATCH(request, { params }) {
  try {
    const { id: eventId } = await params;

    const result = await getOwnedEvent(eventId);

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    const body = await request.json();
    const ticketId = body.ticketId;

    if (typeof ticketId !== "string" || !ticketId) {
      return NextResponse.json(
        { error: "Ticket ID is required." },
        { status: 400 },
      );
    }

    const parsed = ticketSchema.safeParse({
      name: body.name,
      quantity: body.quantity,
      registrationStart: body.registrationStart ?? null,
      registrationEnd: body.registrationEnd ?? null,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 },
      );
    }

    const [existing] = await db
      .select()
      .from(ticketCategories)
      .where(
        and(
          eq(ticketCategories.id, ticketId),
          eq(ticketCategories.eventId, eventId),
        ),
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Ticket category not found." },
        { status: 404 },
      );
    }

    if (parsed.data.quantity < existing.soldCount) {
      return NextResponse.json(
        {
          error: `Quantity cannot be lower than the ${existing.soldCount} tickets already sold.`,
        },
        { status: 400 },
      );
    }

    const [ticket] = await db
      .update(ticketCategories)
      .set({
        name: parsed.data.name,
        quantity: parsed.data.quantity,
        registrationStart: parsed.data.registrationStart
          ? new Date(parsed.data.registrationStart)
          : null,
        registrationEnd: parsed.data.registrationEnd
          ? new Date(parsed.data.registrationEnd)
          : null,
      })
      .where(
        and(
          eq(ticketCategories.id, ticketId),
          eq(ticketCategories.eventId, eventId),
        ),
      )
      .returning();

    return NextResponse.json({
      message: "Ticket category updated.",
      ticket,
    });
  } catch (error) {
    console.error("Update ticket error:", error);

    return NextResponse.json(
      { error: "Could not update ticket category." },
      { status: 500 },
    );
  }
}

// DELETE: Delete a ticket category
export async function DELETE(request, { params }) {
  try {
    const { id: eventId } = await params;

    const result = await getOwnedEvent(eventId);

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    const { searchParams } = new URL(request.url);
    const ticketId = searchParams.get("ticketId");

    if (!ticketId) {
      return NextResponse.json(
        { error: "Ticket ID is required." },
        { status: 400 },
      );
    }

    const [existing] = await db
      .select()
      .from(ticketCategories)
      .where(
        and(
          eq(ticketCategories.id, ticketId),
          eq(ticketCategories.eventId, eventId),
        ),
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Ticket category not found." },
        { status: 404 },
      );
    }

    if (existing.soldCount > 0) {
      return NextResponse.json(
        {
          error:
            "This ticket category has registrations and cannot be deleted.",
        },
        { status: 409 },
      );
    }

    await db
      .delete(ticketCategories)
      .where(
        and(
          eq(ticketCategories.id, ticketId),
          eq(ticketCategories.eventId, eventId),
        ),
      );

    return NextResponse.json({
      message: "Ticket category deleted.",
    });
  } catch (error) {
    console.error("Delete ticket error:", error);

    return NextResponse.json(
      { error: "Could not delete ticket category." },
      { status: 500 },
    );
  }
}
