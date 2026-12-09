import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { organizations } from "@/lib/db/schema";

const organizationSchema = z.object({
  name: z.string().trim().min(2, "Organization name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  description: z.string().trim().optional(),
});

const updateOrganizationSchema = organizationSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update",
  );

export async function POST(request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = organizationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 },
      );
    }

    const [existing] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.clerkUserId, userId))
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { error: "Organization already exists" },
        { status: 409 },
      );
    }

    const [organization] = await db
      .insert(organizations)
      .values({
        clerkUserId: userId,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        description: parsed.data.description || null,
      })
      .returning();

    return NextResponse.json(
      { message: "Organization created", organization },
      { status: 201 },
    );
  } catch (error) {
    console.error("Organization creation error:", error);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

export async function PATCH(request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = updateOrganizationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 },
      );
    }

    const [existing] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.clerkUserId, userId))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 },
      );
    }

    const [updatedOrganization] = await db
      .update(organizations)
      .set(parsed.data)
      .where(eq(organizations.clerkUserId, userId))
      .returning();

    return NextResponse.json({
      message: "Organization updated successfully",
      organization: updatedOrganization,
    });
  } catch (error) {
    console.error("Organization update error:", error);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
