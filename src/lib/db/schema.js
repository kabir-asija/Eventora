import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

// Organizations
export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: varchar("clerk_user_id", { length: 255 }).notNull().unique(),
    name: varchar("name", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 30 }),
    description: text("description"),
    logoUrl: text("logo_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("organizations_email_idx").on(table.email)],
);

// Events
export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),

    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull().unique(),
    description: text("description"),
    category: varchar("category", { length: 100 }),

    startAt: timestamp("start_at", { withTimezone: true }),
    endAt: timestamp("end_at", { withTimezone: true }),

    venue: text("venue"),
    eventMode: varchar("event_mode", { length: 20 }).default("offline"),
    organizerName: varchar("organizer_name", { length: 255 }),
    contactEmail: varchar("contact_email", { length: 255 }),

    bannerUrl: text("banner_url"),
    logoUrl: text("logo_url"),

    landingPageSettings: jsonb("landing_page_settings").default({}).notNull(),

    status: varchar("status", { length: 20 }).default("draft").notNull(),

    maxRegistrations: integer("max_registrations"),
    registrationStart: timestamp("registration_start", {
      withTimezone: true,
    }),
    registrationEnd: timestamp("registration_end", {
      withTimezone: true,
    }),

    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("events_organization_idx").on(table.organizationId)],
);

// Landing page sections
export const eventSections = pgTable("event_sections", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id")
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 50 }).notNull(),
  title: varchar("title", { length: 255 }),
  content: jsonb("content").default({}),
  sortOrder: integer("sort_order").default(0).notNull(),
});

// Dynamic registration fields
export const registrationFields = pgTable("registration_fields", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id")
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  fieldKey: varchar("field_key", { length: 100 }).notNull(),
  label: varchar("label", { length: 255 }).notNull(),
  type: varchar("type", { length: 30 }).notNull(),
  required: boolean("required").default(false).notNull(),
  options: jsonb("options").default([]),
  sortOrder: integer("sort_order").default(0).notNull(),
});

// Ticket categories
export const ticketCategories = pgTable("ticket_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id")
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  quantity: integer("quantity").notNull(),
  soldCount: integer("sold_count").default(0).notNull(),
  registrationStart: timestamp("registration_start", {
    withTimezone: true,
  }),
  registrationEnd: timestamp("registration_end", {
    withTimezone: true,
  }),
});

// Registrations
export const registrations = pgTable(
  "registrations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    ticketCategoryId: uuid("ticket_category_id").references(
      () => ticketCategories.id,
      { onDelete: "set null" },
    ),

    registrationCode: varchar("registration_code", { length: 50 })
      .notNull()
      .unique(),

    participantName: varchar("participant_name", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 30 }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("registrations_event_idx").on(table.eventId),
    index("registrations_email_idx").on(table.email),
  ],
);

// Custom registration answers
export const registrationAnswers = pgTable("registration_answers", {
  id: uuid("id").defaultRandom().primaryKey(),
  registrationId: uuid("registration_id")
    .notNull()
    .references(() => registrations.id, { onDelete: "cascade" }),
  fieldId: uuid("field_id")
    .notNull()
    .references(() => registrationFields.id, { onDelete: "cascade" }),
  value: jsonb("value"),
});
