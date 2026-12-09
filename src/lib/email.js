
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

export async function sendConfirmationEmail({
  participantName,
  participantEmail,
  eventName,
  eventDate,
  venue,
  ticketName,
  registrationCode,
}) {
  const safeName = escapeHtml(participantName);
  const safeEvent = escapeHtml(eventName);
  const safeDate = escapeHtml(eventDate);
  const safeVenue = escapeHtml(venue || "To be announced");
  const safeTicket = escapeHtml(ticketName || "General Registration");
  const safeCode = escapeHtml(registrationCode);

  return transporter.sendMail({
    from: `"Eventora" <${process.env.EMAIL_USER}>`,
    to: participantEmail,
    subject: `Registration confirmed - ${eventName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#1e293b;">
        <h1 style="color:#4f46e5;">Registration Confirmed!</h1>
        <p>Hi ${safeName},</p>
        <p>Your registration for <strong>${safeEvent}</strong> was successful.</p>
        <div style="background:#f8fafc;padding:20px;border-radius:12px;">
          <p><strong>Event:</strong> ${safeEvent}</p>
          <p><strong>Date:</strong> ${safeDate}</p>
          <p><strong>Venue:</strong> ${safeVenue}</p>
          <p><strong>Ticket:</strong> ${safeTicket}</p>
          <p><strong>Registration ID:</strong> ${safeCode}</p>
        </div>
        <p>Please keep this email as your registration confirmation.</p>
        <p>Thank you,<br/>Team Eventora</p>
      </div>
    `,
  });
}
