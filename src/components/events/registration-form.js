
"use client";

import { useState } from "react";

const inputClass =
  "mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const errorClass = "mt-1.5 text-xs text-red-600";

export default function RegistrationForm({ eventId, fields, tickets }) {
  const [formData, setFormData] = useState({
    participantName: "",
    email: "",
    phone: "",
    ticketCategoryId: "",
  });

  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const now = Date.now();

  const availableTickets = tickets.filter((ticket) => {
    const hasCapacity = ticket.soldCount < ticket.quantity;

    const beforeStart =
      !ticket.registrationStart ||
      new Date(ticket.registrationStart).getTime() <= now;

    const beforeEnd =
      !ticket.registrationEnd ||
      new Date(ticket.registrationEnd).getTime() > now;

    return hasCapacity && beforeStart && beforeEnd;
  });

  function updateField(name, value) {
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  }

  function updateAnswer(fieldId, value) {
    setAnswers((previous) => ({
      ...previous,
      [fieldId]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [fieldId]: "",
    }));
  }

  function validateForm() {
    const newErrors = {};

    // Default fields
    if (!formData.participantName.trim()) {
      newErrors.participantName = "Full name is required.";
    } else if (formData.participantName.trim().length < 2) {
      newErrors.participantName = "Name must be at least 2 characters.";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (formData.phone.trim()) {
      const phoneDigits = formData.phone.replace(/\D/g, "");

      if (
        phoneDigits.length < 9 ||
        phoneDigits.length > 15 ||
        !/^[+()\d\s.-]+$/.test(formData.phone)
      ) {
        newErrors.phone = "Please enter a valid phone number.";
      }
    }

    if (tickets.length > 0) {
      if (!formData.ticketCategoryId) {
        newErrors.ticketCategoryId = "Please select a ticket category.";
      } else if (
        !availableTickets.some(
          (ticket) => ticket.id === formData.ticketCategoryId,
        )
      ) {
        newErrors.ticketCategoryId =
          "This ticket is no longer available. Please select another.";
      }
    }

    // Custom fields
    fields.forEach((field) => {
      const value = answers[field.id];

      if (field.required) {
        const isEmpty =
          value === undefined ||
          value === null ||
          (typeof value === "string" && !value.trim()) ||
          (Array.isArray(value) && value.length === 0);

        if (isEmpty) {
          newErrors[field.id] = `${field.label} is required.`;
          return;
        }
      }

      if (value && typeof value === "string") {
        if (field.type === "email" && !emailRegex.test(value.trim())) {
          newErrors[field.id] = "Please enter a valid email address.";
        }

        if (field.type === "phone") {
          const phoneDigits = value.replace(/\D/g, "");

          if (
            phoneDigits.length < 7 ||
            phoneDigits.length > 15 ||
            !/^[+()\d\s.-]+$/.test(value)
          ) {
            newErrors[field.id] = "Please enter a valid phone number.";
          }
        }
      }
    });

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (loading) return;

    setError("");

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/registrations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          eventId,
          ...formData,
          answers,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Registration failed.");
      }

      window.location.href = `/events/confirmation/${data.registration.registrationCode}`;
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function renderCustomField(field) {
    const value = answers[field.id] ?? "";

    const commonProps = {
      id: field.fieldKey,
      name: field.fieldKey,
      value,
      onChange: (e) => updateAnswer(field.id, e.target.value),
      className: inputClass,
      "aria-invalid": Boolean(errors[field.id]),
    };

    if (field.type === "long_text") {
      return <textarea {...commonProps} rows={4} />;
    }

    if (field.type === "dropdown") {
      return (
        <select {...commonProps}>
          <option value="">Select an option</option>
          {(field.options || []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === "radio") {
      return (
        <div className="mt-3 space-y-2">
          {(field.options || []).map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={field.fieldKey}
                value={option}
                checked={value === option}
                onChange={() => updateAnswer(field.id, option)}
                className="accent-indigo-600"
              />
              {option}
            </label>
          ))}
        </div>
      );
    }

    if (field.type === "checkbox") {
      const selected = Array.isArray(value) ? value : [];

      return (
        <div className="mt-3 space-y-2">
          {(field.options || []).map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={(e) =>
                  updateAnswer(
                    field.id,
                    e.target.checked
                      ? [...selected, option]
                      : selected.filter((item) => item !== option),
                  )
                }
                className="accent-indigo-600"
              />
              {option}
            </label>
          ))}
        </div>
      );
    }

    const inputTypes = {
      short_text: "text",
      email: "email",
      phone: "tel",
      number: "number",
      date: "date",
    };

    return (
      <input
        {...commonProps}
        type={inputTypes[field.type] || "text"}
      />
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6"
    >
      {/* Full name */}
      <div>
        <label className="text-sm font-semibold">
          Full name *
        </label>
        <input
          required
          value={formData.participantName}
          onChange={(e) =>
            updateField("participantName", e.target.value)
          }
          className={inputClass}
          placeholder="Enter your full name"
          aria-invalid={Boolean(errors.participantName)}
        />
        {errors.participantName && (
          <p className={errorClass}>{errors.participantName}</p>
        )}
      </div>

      {/* Email */}
      <div>
        <label className="text-sm font-semibold">
          Email address *
        </label>
        <input
          type="email"
          required
          value={formData.email}
          onChange={(e) => updateField("email", e.target.value)}
          className={inputClass}
          placeholder="you@example.com"
          aria-invalid={Boolean(errors.email)}
        />
        {errors.email && (
          <p className={errorClass}>{errors.email}</p>
        )}
      </div>

      {/* Phone */}
      <div>
        <label className="text-sm font-semibold">
          Phone number
        </label>
        <input
          type="tel"
          value={formData.phone}
          onChange={(e) => updateField("phone", e.target.value)}
          className={inputClass}
          placeholder="Your phone number"
          aria-invalid={Boolean(errors.phone)}
        />
        {errors.phone && (
          <p className={errorClass}>{errors.phone}</p>
        )}
      </div>

      {/* Ticket category */}
      {tickets.length > 0 && (
        <div>
          <label className="text-sm font-semibold">
            Ticket category *
          </label>
          <select
            required
            value={formData.ticketCategoryId}
            onChange={(e) =>
              updateField("ticketCategoryId", e.target.value)
            }
            className={inputClass}
            aria-invalid={Boolean(errors.ticketCategoryId)}
          >
            <option value="">Choose a ticket</option>
            {availableTickets.map((ticket) => (
              <option key={ticket.id} value={ticket.id}>
                {ticket.name} — {ticket.quantity - ticket.soldCount} available
              </option>
            ))}
          </select>

          {errors.ticketCategoryId && (
            <p className={errorClass}>{errors.ticketCategoryId}</p>
          )}

          {availableTickets.length === 0 && (
            <p className="mt-2 text-sm text-red-600">
              All tickets are currently sold out.
            </p>
          )}
        </div>
      )}

      {/* Custom fields */}
      {fields.map((field) => (
        <div key={field.id}>
          <label
            htmlFor={field.fieldKey}
            className="text-sm font-semibold"
          >
            {field.label}
            {field.required ? " *" : ""}
          </label>

          {renderCustomField(field)}

          {errors[field.id] && (
            <p className={errorClass}>{errors[field.id]}</p>
          )}
        </div>
      ))}

      {/* API error */}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={
          loading ||
          (tickets.length > 0 && availableTickets.length === 0)
        }
        className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Submitting..." : "Complete Registration"}
      </button>

      <p className="text-center text-xs text-slate-400">
        Your information will only be used for this event.
      </p>
    </form>
  );
}
