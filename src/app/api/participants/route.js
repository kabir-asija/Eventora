import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  organizations,
  events,
  registrations,
  ticketCategories,
} from "@/lib/db/schema";

export async function GET(request) {
  try {
    // 1. Authenticate the user
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Find the user's organization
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

    // 3. Read optional filters
    const { searchParams } = new URL(request.url);

    const eventId = searchParams.get("eventId");
    const search = searchParams.get("search")?.trim().slice(0, 100);

    // 4. Always restrict results to this organization
    const conditions = [eq(events.organizationId, organization.id)];

    if (eventId) {
      conditions.push(eq(registrations.eventId, eventId));
    }

    if (search) {
      const searchPattern = `%${search}%`;

      conditions.push(
        or(
          ilike(registrations.participantName, searchPattern),
          ilike(registrations.email, searchPattern),
          ilike(registrations.registrationCode, searchPattern),
          ilike(events.name, searchPattern),
        ),
      );
    }

    const eventOptions = await db
      .select({
        id: events.id,
        name: events.name,
      })
      .from(events)
      .where(eq(events.organizationId, organization.id))
      .orderBy(desc(events.createdAt));

    // 5. Fetch registrations with event and ticket details
    const participants = await db
      .select({
        id: registrations.id,
        registrationCode: registrations.registrationCode,
        participantName: registrations.participantName,
        email: registrations.email,
        phone: registrations.phone,
        createdAt: registrations.createdAt,
        eventId: events.id,
        eventName: events.name,
        ticketName: ticketCategories.name,
      })
      .from(registrations)
      .innerJoin(events, eq(registrations.eventId, events.id))
      .leftJoin(
        ticketCategories,
        eq(registrations.ticketCategoryId, ticketCategories.id),
      )
      .where(and(...conditions))
      .orderBy(desc(registrations.createdAt))
      .limit(5000);

    return NextResponse.json({ participants, eventOptions });
  } catch (error) {
    console.error("Fetch participants error:", error);

    return NextResponse.json(
      { error: "Could not fetch participants." },
      { status: 500 },
    );
  }
}
