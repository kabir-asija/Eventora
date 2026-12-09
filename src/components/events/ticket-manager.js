
"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Ticket, Trash2, Pencil, X } from "lucide-react";

const emptyForm = {
  name: "",
  quantity: "",
  registrationStart: "",
  registrationEnd: "",
};

export default function TicketManager({ eventId }) {
  const [tickets, setTickets] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`/api/events/${eventId}/tickets`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load tickets.");
      }

      setTickets(data.tickets || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  }

  function openEditForm(ticket) {
    setEditingId(ticket.id);

    setForm({
      name: ticket.name,
      quantity: String(ticket.quantity),
      registrationStart: ticket.registrationStart
        ? new Date(ticket.registrationStart).toISOString().slice(0, 16)
        : "",
      registrationEnd: ticket.registrationEnd
        ? new Date(ticket.registrationEnd).toISOString().slice(0, 16)
        : "",
    });

    setError("");
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        name: form.name.trim(),
        quantity: Number(form.quantity),
        registrationStart: form.registrationStart
          ? new Date(form.registrationStart).toISOString()
          : null,
        registrationEnd: form.registrationEnd
          ? new Date(form.registrationEnd).toISOString()
          : null,
      };

      const response = await fetch(`/api/events/${eventId}/tickets`, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          editingId ? { ...payload, ticketId: editingId } : payload
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not save ticket.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await fetchTickets();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteTicket(ticketId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this ticket category?"
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await fetch(
        `/api/events/${eventId}/tickets?ticketId=${ticketId}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not delete ticket.");
      }

      await fetchTickets();
    } catch (err) {
      setError(err.message);
    }
  }

  const totalQuantity = tickets.reduce(
    (sum, ticket) => sum + ticket.quantity,
    0
  );

  const totalSold = tickets.reduce(
    (sum, ticket) => sum + ticket.soldCount,
    0
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">Ticket categories</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {tickets.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">Total ticket capacity</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {totalQuantity}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">Tickets sold</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {totalSold}
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Ticket categories
          </h2>
          <p className="text-sm text-slate-500">
            Configure the tickets available for this event.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={17} />
          Add ticket category
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border bg-white p-5 sm:p-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              {editingId ? "Edit ticket category" : "New ticket category"}
            </h3>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-2 hover:bg-slate-100"
              aria-label="Close form"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Ticket name
              </label>
              <input
                required
                minLength={2}
                maxLength={100}
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. General Admission"
                className="h-11 w-full rounded-lg border px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Total quantity
              </label>
              <input
                required
                type="number"
                min={1}
                step={1}
                value={form.quantity}
                onChange={(e) => updateField("quantity", e.target.value)}
                placeholder="e.g. 100"
                className="h-11 w-full rounded-lg border px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Registration starts (optional)
              </label>
              <input
                type="datetime-local"
                value={form.registrationStart}
                onChange={(e) => updateField("registrationStart", e.target.value)}
                className="h-11 w-full rounded-lg border px-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Registration ends (optional)
              </label>
              <input
                type="datetime-local"
                value={form.registrationEnd}
                onChange={(e) => updateField("registrationEnd", e.target.value)}
                className="h-11 w-full rounded-lg border px-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Save changes" : "Create category"}
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border px-5 py-2.5 text-sm font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-xl border bg-white p-10 text-center text-sm text-slate-500">
          Loading ticket categories...
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-xl border bg-white px-6 py-14 text-center">
          <Ticket className="mx-auto mb-3 text-slate-300" size={36} />
          <h3 className="font-semibold text-slate-800">
            No ticket categories yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Create your first ticket category to start accepting registrations.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => {
            const remaining = ticket.quantity - ticket.soldCount;
            const percentage =
              ticket.quantity > 0
                ? (ticket.soldCount / ticket.quantity) * 100
                : 0;

            return (
              <div
                key={ticket.id}
                className="rounded-xl border bg-white p-5"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-900">
                      {ticket.name}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {ticket.soldCount} sold · {remaining} remaining · {ticket.quantity} total
                    </p>

                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() => openEditForm(ticket)}
                      className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      onClick={() => deleteTicket(ticket.id)}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
