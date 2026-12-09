import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, asc, count, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { events, organizations, registrationFields } from "@/lib/db/schema";

const fieldSchema = z.object({
  label: z.string().trim().min(1).max(255),
  type: z.enum([
    "short_text",
    "long_text",
    "email",
    "phone",
    "number",
    "dropdown",
    "radio",
    "checkbox",
    "date",
  ]),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1).max(255)).default([]),
  sortOrder: z.number().int().min(0).optional(),
});

async function getOwnedEvent(id) {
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
    return { error: "Organization not found", status: 404 };
  }

  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(and(eq(events.id, id), eq(events.organizationId, organization.id)))
    .limit(1);

  if (!event) {
    return { error: "Event not found", status: 404 };
  }

  return { event };
}

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const result = await getOwnedEvent(id);

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    const fields = await db
      .select()
      .from(registrationFields)
      .where(eq(registrationFields.eventId, id))
      .orderBy(asc(registrationFields.sortOrder));

    return NextResponse.json({ fields });
  } catch (error) {
    console.error("Registration fields GET error:", error);

    return NextResponse.json(
      { error: "Could not load registration fields." },
      { status: 500 },
    );
  }
}

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const result = await getOwnedEvent(id);

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    const body = await request.json();
    const parsed = fieldSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 },
      );
    }

    const data = parsed.data;

    if (
      ["dropdown", "radio", "checkbox"].includes(data.type) &&
      data.options.length === 0
    ) {
      return NextResponse.json(
        { error: "Add at least one option for this field type." },
        { status: 400 },
      );
    }

    const [{ value: existingCount }] = await db
      .select({ value: count() })
      .from(registrationFields)
      .where(eq(registrationFields.eventId, id));

    if (existingCount >= 30) {
      return NextResponse.json(
        { error: "You can add up to 30 registration fields per event." },
        { status: 400 },
      );
    }

    const [field] = await db
      .insert(registrationFields)
      .values({
        eventId: id,
        fieldKey: `field_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
        label: data.label,
        type: data.type,
        required: data.required,
        options: data.options,
        sortOrder: data.sortOrder ?? existingCount,
      })
      .returning();

    return NextResponse.json(
      { message: "Registration field added.", field },
      { status: 201 },
    );
  } catch (error) {
    console.error("Registration fields POST error:", error);

    return NextResponse.json(
      { error: "Could not add registration field." },
      { status: 500 },
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const result = await getOwnedEvent(id);

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    const body = await request.json();
    const { fieldId, ...updates } = body;

    if (!fieldId) {
      return NextResponse.json(
        { error: "Field ID is required." },
        { status: 400 },
      );
    }

    const parsed = fieldSchema.partial().safeParse(updates);

    if (!parsed.success || Object.keys(parsed.data || {}).length === 0) {
      return NextResponse.json(
        {
          error: parsed.success
            ? "No changes provided."
            : parsed.error.issues[0].message,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;

    const [existingField] = await db
      .select()
      .from(registrationFields)
      .where(
        and(
          eq(registrationFields.id, fieldId),
          eq(registrationFields.eventId, id),
        ),
      )
      .limit(1);

    if (!existingField) {
      return NextResponse.json(
        { error: "Registration field not found." },
        { status: 404 },
      );
    }

    const nextType = data.type ?? existingField.type;
    const nextOptions = data.options ?? existingField.options ?? [];

    if (
      ["dropdown", "radio", "checkbox"].includes(nextType) &&
      nextOptions.length === 0
    ) {
      return NextResponse.json(
        { error: "Add at least one option for this field type." },
        { status: 400 },
      );
    }

    const [field] = await db
      .update(registrationFields)
      .set(data)
      .where(
        and(
          eq(registrationFields.id, fieldId),
          eq(registrationFields.eventId, id),
        ),
      )
      .returning();

    return NextResponse.json({ message: "Field updated.", field });
  } catch (error) {
    console.error("Registration fields PATCH error:", error);

    return NextResponse.json(
      { error: "Could not update registration field." },
      { status: 500 },
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const result = await getOwnedEvent(id);

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    const { searchParams } = new URL(request.url);
    const fieldId = searchParams.get("fieldId");

    if (!fieldId) {
      return NextResponse.json(
        { error: "Field ID is required." },
        { status: 400 },
      );
    }

    const deleted = await db
      .delete(registrationFields)
      .where(
        and(
          eq(registrationFields.id, fieldId),
          eq(registrationFields.eventId, id),
        ),
      )
      .returning({ id: registrationFields.id });

    if (!deleted.length) {
      return NextResponse.json(
        { error: "Registration field not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ message: "Field deleted." });
  } catch (error) {
    console.error("Registration fields DELETE error:", error);

    return NextResponse.json(
      { error: "Could not delete registration field." },
      { status: 500 },
    );
  }
}
