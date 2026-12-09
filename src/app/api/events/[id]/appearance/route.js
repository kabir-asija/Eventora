import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { events, organizations } from "@/lib/db/schema";

const appearanceSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  backgroundColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  textColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  fontFamily: z.enum(["Inter", "Arial", "Georgia", "Poppins", "Roboto"]),
  template: z.enum(["modern", "classic", "minimal"]),
});

export async function GET(request, { params }) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      .select({
        settings: events.landingPageSettings,
      })
      .from(events)
      .where(and(eq(events.id, id), eq(events.organizationId, organization.id)))
      .limit(1);

    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    return NextResponse.json({
      settings: event.settings || {},
    });
  } catch (error) {
    console.error("Appearance fetch error:", error);

    return NextResponse.json(
      { error: "Could not load appearance settings." },
      { status: 500 },
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = appearanceSchema.safeParse(body);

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

    const [updatedEvent] = await db
      .update(events)
      .set({
        landingPageSettings: parsed.data,
        updatedAt: new Date(),
      })
      .where(and(eq(events.id, id), eq(events.organizationId, organization.id)))
      .returning({
        id: events.id,
        landingPageSettings: events.landingPageSettings,
      });

    if (!updatedEvent) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    return NextResponse.json({
      message: "Appearance settings saved.",
      settings: updatedEvent.landingPageSettings,
    });
  } catch (error) {
    console.error("Appearance update error:", error);

    return NextResponse.json(
      { error: "Could not save appearance settings." },
      { status: 500 },
    );
  }
}
