import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  organizations,
  events,
  registrations,
  ticketCategories,
  registrationAnswers,
  registrationFields,
} from "@/lib/db/schema";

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

    const [registration] = await db
      .select({
        id: registrations.id,
        registrationCode: registrations.registrationCode,
        participantName: registrations.participantName,
        email: registrations.email,
        phone: registrations.phone,
        createdAt: registrations.createdAt,
        eventId: events.id,
        eventName: events.name,
        eventSlug: events.slug,
        eventStartAt: events.startAt,
        eventVenue: events.venue,
        ticketName: ticketCategories.name,
      })
      .from(registrations)
      .innerJoin(events, eq(registrations.eventId, events.id))
      .leftJoin(
        ticketCategories,
        eq(registrations.ticketCategoryId, ticketCategories.id),
      )
      .where(
        and(
          eq(registrations.id, id),
          eq(events.organizationId, organization.id),
        ),
      )
      .limit(1);

    if (!registration) {
      return NextResponse.json(
        { error: "Registration not found." },
        { status: 404 },
      );
    }

    const answers = await db
      .select({
        label: registrationFields.label,
        type: registrationFields.type,
        value: registrationAnswers.value,
      })
      .from(registrationAnswers)
      .innerJoin(
        registrationFields,
        eq(registrationAnswers.fieldId, registrationFields.id),
      )
      .where(eq(registrationAnswers.registrationId, registration.id));

    return NextResponse.json({
      registration,
      answers,
    });
  } catch (error) {
    console.error("Fetch registration details error:", error);

    return NextResponse.json(
      { error: "Could not fetch registration details." },
      { status: 500 },
    );
  }
}
