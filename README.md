# Eventora – Event Management & Registration Platform

Eventora is a full-stack event management platform that allows organizations to create, publish, and manage events while collecting participant registrations through customizable public event pages.

## Features

### Organization & Authentication
- Organization onboarding and registration.
- Secure authentication using Clerk.
- One organization per Clerk account.
- Organization-level data isolation.

### Event Management
- Create, edit, publish, unpublish, cancel, and delete events.
- Manage event details, dates, venues, and registration periods.
- Dashboard with event statistics and registration counts.

### Landing Page Builder
- Build public event landing pages.
- Add, edit, remove, and reorder content sections.
- Support for About, Schedule, Speakers, Sponsors, Venue, FAQs, and Contact sections.
- Preview event pages before publishing.

### Registration Form Builder
- Create custom registration fields.
- Support for text, long text, email, phone, number, dropdown, radio, checkbox, and date fields.
- Configure required fields and options.
- Built-in participant name, email, phone, and ticket category fields.

### Tickets & Registrations
- Create and manage multiple free ticket categories.
- Configure ticket quantities and registration periods.
- Track ticket availability.
- Public registration without requiring visitor authentication.
- Registration confirmation page with a unique registration ID.
- Email confirmation using Gmail SMTP.

### Participant Management
- View registrations across events.
- Search and filter participants.
- Export filtered registrations to CSV.
- View individual registration details and custom form answers.

## Tech Stack

- **Frontend:** Next.js, React, JavaScript, Tailwind CSS
- **UI Components:** shadcn/ui, Lucide React
- **Authentication:** Clerk
- **Database:** Neon PostgreSQL
- **ORM:** Drizzle ORM
- **Validation:** Zod
- **Email:** Nodemailer with Gmail SMTP

## Getting Started

### Prerequisites

- Node.js and npm
- A Clerk account and application
- A Neon PostgreSQL database
- A Gmail account with an App Password for email confirmations

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd eventora
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root using `.env.example` as a template.

Add your own credentials:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
DATABASE_URL=
NEXT_PUBLIC_APP_URL=http://localhost:3000
EMAIL_USER=
EMAIL_APP_PASSWORD=
```

Never commit `.env.local` or expose your secret keys.

### 4. Set up the database

Generate the Drizzle migrations:

```bash
npm run db:generate
```

Apply migrations to your Neon database:

```bash
npm run db:migrate
```

To inspect the database, run:

```bash
npm run db:studio
```

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Database Design

The application uses the following main tables:

| Table | Purpose |
|---|---|
| `organizations` | Organization details and Clerk account association |
| `events` | Event information and publishing status |
| `eventSections` | Landing page sections and content |
| `registrationFields` | Custom registration form field definitions |
| `ticketCategories` | Ticket types, quantities, and sold counts |
| `registrations` | Participant registration records |
| `registrationAnswers` | Answers submitted for custom registration fields |

### Relationships

- One organization can own multiple events.
- One event can have multiple landing page sections.
- One event can have multiple registration fields.
- One event can have multiple ticket categories.
- One event can have multiple registrations.
- One registration can have multiple custom field answers.

## Security

- Clerk authentication protects organization dashboard and management APIs.
- Organization ownership is checked server-side.
- Organization-owned event and participant queries are scoped to the authenticated organization.
- Public visitors can access published event pages and registration endpoints without logging in.
- Registration input is validated before processing.
- Ticket inventory is updated atomically to prevent overselling individual ticket categories.

## Testing

Recommended manual testing workflow:

1. Create an organization.
2. Create an event.
3. Add landing page sections.
4. Configure registration fields.
5. Create ticket categories.
6. Publish the event.
7. Open the public event page in a logged-out browser.
8. Submit a participant registration.
9. Verify the confirmation page and confirmation email.
10. Check participant details and CSV export in the dashboard.
11. Test editing, closing, cancelling, and deleting events.

## Deployment

Deployment URL: `ADD_DEPLOYED_URL`

Configure all required environment variables in your hosting provider before deployment. Run database migrations against the production database.

## Known Limitations

- Each Clerk account currently supports one organization owner.
- Multiple organization team members and role-based permissions are not implemented.
- QR-code ticket scanning is not implemented.
- Email delivery failures do not undo an already-created registration; failed delivery is logged.

## Future Improvements

- QR-code generation and event check-in.
- Organization team management and roles.
- Registration attendance tracking.
- Advanced analytics and reporting.
- Automated email retry handling.

---

Built with Next.js, Neon PostgreSQL, Drizzle ORM, and Clerk.