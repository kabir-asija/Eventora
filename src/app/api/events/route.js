
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { events, organizations } from "@/lib/db/schema";

const eventSchema = z
  .object({
    name: z.string().trim().min(3).max(255),
    description: z.string().trim().max(5000).optional().nullable(),
    category: z.string().trim().max(100).optional().nullable(),

    startAt: z.string().datetime(),
    endAt: z.string().datetime(),

    venue: z.string().trim().max(1000).optional().nullable(),
    eventMode: z.enum(["offline", "online", "hybrid"]),

    organizerName: z.string().trim().max(255).optional().nullable(),
    contactEmail: z.string().email().optional().nullable(),

    maxRegistrations: z.number().int().positive().optional().nullable(),

    registrationStart: z.string().datetime().optional().nullable(),
    registrationEnd: z.string().datetime().optional().nullable(),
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

function createSlug(name) {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 180);

  return `${base || "event"}-${randomUUID().slice(0, 8)}`;
}

export async function POST(request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = eventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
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
        { error: "Organization not found. Complete onboarding first." },
        { status: 404 }
      );
    }

    const data = parsed.data;

    const [event] = await db
      .insert(events)
      .values({
        organizationId: organization.id,
        name: data.name,
        slug: createSlug(data.name),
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
      })
      .returning();

    return NextResponse.json(
      {
        message: "Event created successfully.",
        event,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Event creation error:", error);

    return NextResponse.json(
      { error: "Could not create event. Please try again." },
      { status: 500 }
    );
  }
}
