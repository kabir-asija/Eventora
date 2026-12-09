"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  GripVertical,
  Save,
  Loader2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

const fieldTypes = [
  { value: "short_text", label: "Short text" },
  { value: "long_text", label: "Long text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "number", label: "Number" },
  { value: "dropdown", label: "Dropdown" },
  { value: "radio", label: "Radio buttons" },
  { value: "checkbox", label: "Checkboxes" },
  { value: "date", label: "Date" },
];

const optionTypes = ["dropdown", "radio", "checkbox"];

const defaultFields = [
  { label: "Full Name", type: "Text", required: true },
  { label: "Email Address", type: "Email", required: true },
  { label: "Phone Number", type: "Phone", required: false },
  { label: "Ticket Category", type: "Ticket selection", required: true },
];

const reservedLabels = [
  "full name",
  "name",
  "email",
  "email address",
  "phone",
  "phone number",
  "ticket category",
];

export default function RegistrationFormBuilder({ eventId }) {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadFields() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/events/${eventId}/fields`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load fields.");
      }

      setFields(data.fields || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFields();
  }, [eventId]);

  function updateField(index, key, value) {
    setFields((current) =>
      current.map((field, i) =>
        i === index ? { ...field, [key]: value } : field,
      ),
    );
  }

  function addField() {
    if (fields.length >= 30) {
      setError("You can add up to 30 fields.");
      return;
    }

    setFields((current) => [
      ...current,
      {
        id: `new-${Date.now()}`,
        label: "",
        type: "short_text",
        required: false,
        options: [],
      },
    ]);

    setError("");
    setMessage("");
  }

  function addOption(index) {
    setFields((current) =>
      current.map((field, i) =>
        i === index
          ? { ...field, options: [...(field.options || []), ""] }
          : field,
      ),
    );
  }

  function updateOption(fieldIndex, optionIndex, value) {
    setFields((current) =>
      current.map((field, i) =>
        i === fieldIndex
          ? {
              ...field,
              options: field.options.map((option, j) =>
                j === optionIndex ? value : option,
              ),
            }
          : field,
      ),
    );
  }

  function removeOption(fieldIndex, optionIndex) {
    setFields((current) =>
      current.map((field, i) =>
        i === fieldIndex
          ? {
              ...field,
              options: field.options.filter((_, j) => j !== optionIndex),
            }
          : field,
      ),
    );
  }

  function moveField(index, direction) {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= fields.length) return;

    setFields((current) => {
      const updated = [...current];
      [updated[index], updated[nextIndex]] = [
        updated[nextIndex],
        updated[index],
      ];
      return updated;
    });
  }

  async function saveFields() {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const savedFields = [];

      for (let index = 0; index < fields.length; index++) {
        const field = fields[index];

        const payload = {
          label: field.label.trim(),
          type: field.type,
          required: field.required,
          options: optionTypes.includes(field.type)
            ? field.options.map((option) => option.trim()).filter(Boolean)
            : [],
          sortOrder: index,
        };

        if (!payload.label) {
          throw new Error(`Field ${index + 1} needs a label.`);
        }

        const normalizedLabel = payload.label.toLowerCase().trim();

        if (reservedLabels.includes(normalizedLabel)) {
          throw new Error(
            `"${payload.label}" is already a default field. You cannot add it again.`,
          );
        }

        if (optionTypes.includes(field.type) && payload.options.length === 0) {
          throw new Error(`Add at least one option to "${payload.label}".`);
        }

        const isNew = String(field.id).startsWith("new-");

        const response = await fetch(`/api/events/${eventId}/fields`, {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isNew ? payload : { ...payload, fieldId: field.id },
          ),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Could not save fields.");
        }

        savedFields.push(data.field);
      }

      await loadFields();
      setMessage("Registration form saved successfully.");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteField(index) {
    const field = fields[index];

    // Newly added fields have not been saved yet.
    if (String(field.id).startsWith("new-")) {
      setFields((current) => current.filter((_, i) => i !== index));
      return;
    }

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `/api/events/${eventId}/fields?fieldId=${field.id}`,
        { method: "DELETE" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not delete field.");
      }

      setFields((current) => current.filter((_, i) => i !== index));
      setMessage("Field deleted successfully.");
    } catch (err) {
      setError(err.message || "Could not delete field.");
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Registration fields
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Customize the information you collect from participants.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={addField}
            disabled={fields.length >= 30}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Plus size={17} />
            Add field
          </button>

          <button
            type="button"
            onClick={saveFields}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            Save form
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      <div className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Default fields
          </h3>
          <p className="text-sm text-slate-500">
            These fields are automatically included in every registration form.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {defaultFields.map((field) => (
            <div
              key={field.label}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {field.label}
                  {field.required && (
                    <span className="ml-1 text-red-500">*</span>
                  )}
                </p>
                <p className="mt-1 text-xs text-slate-500">{field.type}</p>
              </div>

              <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-700">
                Built-in
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-200 pt-6">
        <h3 className="text-base font-semibold text-slate-900">
          Custom fields
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Add additional information you want to collect from participants.
        </p>
      </div>

      {fields.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <p className="font-medium text-slate-700">No custom fields yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Add fields to collect additional participant information.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <GripVertical size={17} className="text-slate-400" />
                  Field {index + 1}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveField(index, -1)}
                    disabled={index === 0}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    aria-label="Move field up"
                  >
                    <ChevronUp size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => moveField(index, 1)}
                    disabled={index === fields.length - 1}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    aria-label="Move field down"
                  >
                    <ChevronDown size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteField(index)}
                    className="rounded-md p-2 text-red-500 hover:bg-red-50"
                    aria-label="Delete field"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Field label
                  </label>
                  <input
                    value={field.label}
                    onChange={(e) =>
                      updateField(index, "label", e.target.value)
                    }
                    placeholder="e.g. Company name"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Field type
                  </label>
                  <select
                    value={field.type}
                    onChange={(e) => {
                      const type = e.target.value;
                      updateField(index, "type", type);
                      if (!optionTypes.includes(type)) {
                        updateField(index, "options", []);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    {fieldTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {optionTypes.includes(field.type) && (
                <div className="mt-4">
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Options
                  </label>

                  <div className="space-y-2">
                    {(field.options || []).map((option, optionIndex) => (
                      <div key={optionIndex} className="flex gap-2">
                        <input
                          value={option}
                          onChange={(e) =>
                            updateOption(index, optionIndex, e.target.value)
                          }
                          placeholder={`Option ${optionIndex + 1}`}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => removeOption(index, optionIndex)}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          aria-label="Remove option"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => addOption(index)}
                    className="mt-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    + Add option
                  </button>
                </div>
              )}

              <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) =>
                    updateField(index, "required", e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                />
                Required field
              </label>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={saveFields}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <Save size={17} />
          {saving ? "Saving..." : "Save registration form"}
        </button>
      </div>
    </div>
  );
}
