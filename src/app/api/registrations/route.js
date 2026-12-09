
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, eq, lt, sql, count } from "drizzle-orm";

import { db } from "@/lib/db";
import { sendConfirmationEmail } from "@/lib/email";
import {
  events,
  registrations,
  registrationFields,
  registrationAnswers,
  ticketCategories,
} from "@/lib/db/schema";

function formatEventDate(date) {
  if (!date) return "To be announced";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

export async function POST(request) {
  let reservedTicketId = null;
  let registrationId = null;

  async function releaseReservedTicket() {
    if (!reservedTicketId) return;

    await db
      .update(ticketCategories)
      .set({
        soldCount: sql`${ticketCategories.soldCount} - 1`,
      })
      .where(eq(ticketCategories.id, reservedTicketId));

    reservedTicketId = null;
  }

  try {
    const body = await request.json();

    const {
      eventId,
      participantName,
      email,
      phone,
      ticketCategoryId,
      answers = {},
    } = body;

    // Basic validation
    if (
      typeof eventId !== "string" ||
      typeof participantName !== "string" ||
      participantName.trim().length < 2 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return NextResponse.json(
        { error: "Please provide a valid name and email address." },
        { status: 400 }
      );
    }

    if (phone !== undefined && phone !== null && typeof phone !== "string") {
      return NextResponse.json(
        { error: "Invalid phone number." },
        { status: 400 }
      );
    }

    if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
      return NextResponse.json(
        { error: "Invalid registration answers." },
        { status: 400 }
      );
    }

    // Find published event
    const [event] = await db
      .select()
      .from(events)
      .where(and(eq(events.id, eventId), eq(events.status, "published")))
      .limit(1);

    if (!event) {
      return NextResponse.json(
        { error: "Event not found or registration is unavailable." },
        { status: 404 }
      );
    }

    const now = new Date();

    if (event.registrationStart && now < event.registrationStart) {
      return NextResponse.json(
        { error: "Registration has not started yet." },
        { status: 400 }
      );
    }

    if (event.registrationEnd && now > event.registrationEnd) {
      return NextResponse.json(
        { error: "Registration has closed." },
        { status: 400 }
      );
    }

    if (event.endAt && now > event.endAt) {
      return NextResponse.json(
        { error: "This event has already ended." },
        { status: 400 }
      );
    }

    // Check event-wide registration limit
    const [registrationCount] = await db
      .select({ total: count() })
      .from(registrations)
      .where(eq(registrations.eventId, eventId));

    if (
      event.maxRegistrations !== null &&
      event.maxRegistrations !== undefined &&
      registrationCount.total >= event.maxRegistrations
    ) {
      return NextResponse.json(
        { error: "This event has reached its registration limit." },
        { status: 400 }
      );
    }

    // Load ticket categories
    const tickets = await db
      .select()
      .from(ticketCategories)
      .where(eq(ticketCategories.eventId, eventId));

    if (tickets.length > 0 && !ticketCategoryId) {
      return NextResponse.json(
        { error: "Please select a ticket category." },
        { status: 400 }
      );
    }

    if (tickets.length === 0 && ticketCategoryId) {
      return NextResponse.json(
        { error: "Invalid ticket category." },
        { status: 400 }
      );
    }

    // Atomically reserve a ticket
    if (ticketCategoryId) {
      const ticket = tickets.find((item) => item.id === ticketCategoryId);

      if (!ticket) {
        return NextResponse.json(
          { error: "Invalid ticket category." },
          { status: 400 }
        );
      }

      if (
        (ticket.registrationStart && now < ticket.registrationStart) ||
        (ticket.registrationEnd && now > ticket.registrationEnd)
      ) {
        return NextResponse.json(
          { error: "Registration for this ticket is not available." },
          { status: 400 }
        );
      }

      const [reserved] = await db
        .update(ticketCategories)
        .set({
          soldCount: sql`${ticketCategories.soldCount} + 1`,
        })
        .where(
          and(
            eq(ticketCategories.id, ticketCategoryId),
            eq(ticketCategories.eventId, eventId),
            lt(ticketCategories.soldCount, ticketCategories.quantity)
          )
        )
        .returning({ id: ticketCategories.id });

      if (!reserved) {
        return NextResponse.json(
          { error: "This ticket category is sold out." },
          { status: 400 }
        );
      }

      reservedTicketId = reserved.id;
    }

    // Validate custom registration fields
    const fields = await db
      .select()
      .from(registrationFields)
      .where(eq(registrationFields.eventId, eventId));

    const validFieldIds = new Set(fields.map((field) => field.id));

    for (const answerId of Object.keys(answers)) {
      if (!validFieldIds.has(answerId)) {
        await releaseReservedTicket();

        return NextResponse.json(
          { error: "Invalid registration field." },
          { status: 400 }
        );
      }
    }

    for (const field of fields) {
      const value = answers[field.id];

      const isEmpty =
        value === undefined ||
        value === null ||
        (typeof value === "string" && value.trim() === "") ||
        (Array.isArray(value) && value.length === 0);

      if (field.required && isEmpty) {
        await releaseReservedTicket();

        return NextResponse.json(
          { error: `${field.label} is required.` },
          { status: 400 }
        );
      }

      if (isEmpty) continue;

      if (typeof value !== "string" && !Array.isArray(value)) {
        await releaseReservedTicket();

        return NextResponse.json(
          { error: `Invalid answer for ${field.label}.` },
          { status: 400 }
        );
      }

      if (
        ["dropdown", "radio"].includes(field.type) &&
        (typeof value !== "string" ||
          !(field.options || []).includes(value))
      ) {
        await releaseReservedTicket();

        return NextResponse.json(
          { error: `Invalid option for ${field.label}.` },
          { status: 400 }
        );
      }

      if (
        field.type === "checkbox" &&
        (!Array.isArray(value) ||
          !value.every((item) => (field.options || []).includes(item)))
      ) {
        await releaseReservedTicket();

        return NextResponse.json(
          { error: `Invalid options for ${field.label}.` },
          { status: 400 }
        );
      }
    }

    // Create registration
    const registrationCode = `EVT-${randomUUID()
      .replace(/-/g, "")
      .slice(0, 12)
      .toUpperCase()}`;

    const [registration] = await db
      .insert(registrations)
      .values({
        eventId,
        ticketCategoryId: ticketCategoryId || null,
        registrationCode,
        participantName: participantName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone?.trim() || null,
      })
      .returning();

    registrationId = registration.id;

    // Save custom answers
    const answerRows = fields
      .filter((field) => {
        const value = answers[field.id];

        return (
          value !== undefined &&
          value !== null &&
          value !== ""
        );
      })
      .map((field) => ({
        registrationId: registration.id,
        fieldId: field.id,
        value: answers[field.id],
      }));

    if (answerRows.length > 0) {
      await db.insert(registrationAnswers).values(answerRows);
    }

    // Send confirmation email after registration is saved
    let emailSent = false;

    try {
      const selectedTicket = tickets.find(
        (ticket) => ticket.id === ticketCategoryId
      );

      await sendConfirmationEmail({
        participantName: registration.participantName,
        participantEmail: registration.email,
        eventName: event.name,
        eventDate: formatEventDate(event.startAt),
        venue: event.venue,
        ticketName: selectedTicket?.name || "General Registration",
        registrationCode: registration.registrationCode,
      });

      emailSent = true;
      console.log(
        "Confirmation email sent for:",
        registration.registrationCode
      );
    } catch (emailError) {
      console.error(
        "Confirmation email failed:",
        registration.registrationCode,
        emailError
      );
    }

    return NextResponse.json(
      {
        message: "Registration successful.",
        emailSent,
        registration: {
          registrationCode: registration.registrationCode,
          participantName: registration.participantName,
          email: registration.email,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);

    if (registrationId) {
      await db
        .delete(registrations)
        .where(eq(registrations.id, registrationId))
        .catch(console.error);
    }

    if (reservedTicketId) {
      await db
        .update(ticketCategories)
        .set({
          soldCount: sql`${ticketCategories.soldCount} - 1`,
        })
        .where(eq(ticketCategories.id, reservedTicketId))
        .catch(console.error);
    }

    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}
