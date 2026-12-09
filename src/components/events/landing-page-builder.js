"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  Loader2,
  LayoutTemplate,
  Eye,
  Pencil,
  Monitor,
  Palette,
} from "lucide-react";

const sectionTypes = [
  { value: "about", label: "About" },
  { value: "schedule", label: "Schedule" },
  { value: "speakers", label: "Speakers" },
  { value: "sponsors", label: "Sponsors" },
  { value: "venue", label: "Venue" },
  { value: "faqs", label: "FAQs" },
  { value: "contact", label: "Contact" },
];

const defaultAppearance = {
  primaryColor: "#4f46e5",
  backgroundColor: "#ffffff",
  textColor: "#0f172a",
  fontFamily: "Inter",
  template: "modern",
};

const createSection = (type, sortOrder) => ({
  id: `temp-${Date.now()}-${Math.random()}`,
  type,
  title: sectionTypes.find((item) => item.value === type)?.label || type,
  content: { description: "" },
  sortOrder,
  isNew: true,
});

export default function LandingPageBuilder({ eventId, event }) {
  const [sections, setSections] = useState([]);
  const [appearance, setAppearance] = useState(defaultAppearance);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAppearance, setSavingAppearance] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState("editor");

  const apiUrl = `/api/events/${eventId}/sections`;
  const appearanceUrl = `/api/events/${eventId}/appearance`;

  useEffect(() => {
    async function loadBuilder() {
      try {
        const [sectionsResponse, appearanceResponse] = await Promise.all([
          fetch(apiUrl),
          fetch(appearanceUrl),
        ]);

        const sectionsData = await sectionsResponse.json();
        const appearanceData = await appearanceResponse.json();

        if (!sectionsResponse.ok) {
          throw new Error(sectionsData.error || "Could not load sections.");
        }

        if (!appearanceResponse.ok) {
          throw new Error(
            appearanceData.error || "Could not load appearance settings.",
          );
        }

        setSections(sectionsData.sections || []);

        setAppearance({
          ...defaultAppearance,
          ...(appearanceData.settings || {}),
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadBuilder();
  }, [apiUrl, appearanceUrl]);

  function updateSection(id, updates) {
    setSections((current) =>
      current.map((section) =>
        section.id === id ? { ...section, ...updates } : section,
      ),
    );
    setSuccess("");
  }

  function updateAppearance(key, value) {
    setAppearance((current) => ({
      ...current,
      [key]: value,
    }));
    setSuccess("");
  }

  function addSection(type) {
    setSections((current) => [...current, createSection(type, current.length)]);
    setSuccess("");
  }

  async function saveSection(section) {
    const response = await fetch(apiUrl, {
      method: section.isNew ? "POST" : "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        section.isNew
          ? {
              type: section.type,
              title: section.title,
              content: section.content,
              sortOrder: section.sortOrder,
            }
          : {
              sectionId: section.id,
              title: section.title,
              content: section.content,
              sortOrder: section.sortOrder,
            },
      ),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not save section.");
    }

    return data.section;
  }

  async function saveAll() {
    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const savedSections = [];

      for (let index = 0; index < sections.length; index++) {
        const section = {
          ...sections[index],
          sortOrder: index,
        };

        const saved = await saveSection(section);
        savedSections.push(saved);
      }

      setSections(savedSections);
      setSuccess("Landing page sections saved successfully!");
    } catch (err) {
      setError(err.message || "Could not save your changes.");
    } finally {
      setSaving(false);
    }
  }

  async function saveAppearance() {
    if (savingAppearance) return;

    setSavingAppearance(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(appearanceUrl, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(appearance),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not save appearance settings.");
      }

      setSuccess("Appearance settings saved successfully!");
    } catch (err) {
      setError(err.message || "Could not save appearance settings.");
    } finally {
      setSavingAppearance(false);
    }
  }

  async function deleteSection(section) {
    if (section.isNew) {
      setSections((current) =>
        current.filter((item) => item.id !== section.id),
      );
      return;
    }

    if (!window.confirm("Delete this section?")) return;

    try {
      const response = await fetch(`${apiUrl}?sectionId=${section.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not delete section.");
      }

      setSections((current) =>
        current.filter((item) => item.id !== section.id),
      );

      setSuccess("Section deleted.");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  function moveSection(index, direction) {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= sections.length) return;

    setSections((current) => {
      const updated = [...current];

      [updated[index], updated[nextIndex]] = [
        updated[nextIndex],
        updated[index],
      ];

      return updated.map((section, position) => ({
        ...section,
        sortOrder: position,
      }));
    });

    setSuccess("");
  }

  if (loading) {
    return (
      <div className="flex min-h-60 items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="animate-spin" size={18} />
        Loading landing page builder...
      </div>
    );
  }

  const previewFont =
    appearance.fontFamily === "Georgia"
      ? "Georgia, serif"
      : appearance.fontFamily === "Arial"
        ? "Arial, sans-serif"
        : appearance.fontFamily === "Roboto"
          ? "Roboto, sans-serif"
          : appearance.fontFamily === "Poppins"
            ? "Poppins, sans-serif"
            : "Inter, sans-serif";

  const previewTemplateClasses = {
    modern: "rounded-2xl shadow-sm",
    classic: "rounded-none border-y-4",
    minimal: "rounded-none shadow-none",
  };

  return (
    <div className="space-y-6">
      {/* Editor / Preview tabs */}
      <div className="flex w-fit items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setActiveTab("editor")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "editor"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Pencil size={16} />
          Editor
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("preview")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === "preview"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Eye size={16} />
          Preview
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {success}
        </p>
      )}

      {/* Editor */}
      {activeTab === "editor" ? (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="h-fit space-y-6">
            {/* Add sections */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center gap-2">
                <Plus size={18} className="text-indigo-600" />
                <h2 className="font-semibold text-slate-900">Add a section</h2>
              </div>

              <div className="space-y-2">
                {sectionTypes.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => addSection(type.value)}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {type.label}
                    <Plus size={16} />
                  </button>
                ))}
              </div>
            </div>

            {/* Appearance settings */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-5 flex items-center gap-2">
                <Palette size={18} className="text-indigo-600" />
                <h2 className="font-semibold text-slate-900">
                  Page appearance
                </h2>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Primary color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={appearance.primaryColor}
                      onChange={(e) =>
                        updateAppearance("primaryColor", e.target.value)
                      }
                      className="h-10 w-14 cursor-pointer rounded border border-slate-200"
                    />
                    <span className="text-sm text-slate-500">
                      {appearance.primaryColor}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Background color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={appearance.backgroundColor}
                      onChange={(e) =>
                        updateAppearance("backgroundColor", e.target.value)
                      }
                      className="h-10 w-14 cursor-pointer rounded border border-slate-200"
                    />
                    <span className="text-sm text-slate-500">
                      {appearance.backgroundColor}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Text color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={appearance.textColor}
                      onChange={(e) =>
                        updateAppearance("textColor", e.target.value)
                      }
                      className="h-10 w-14 cursor-pointer rounded border border-slate-200"
                    />
                    <span className="text-sm text-slate-500">
                      {appearance.textColor}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Font family
                  </label>
                  <select
                    value={appearance.fontFamily}
                    onChange={(e) =>
                      updateAppearance("fontFamily", e.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500"
                  >
                    {["Inter", "Arial", "Georgia", "Poppins", "Roboto"].map(
                      (font) => (
                        <option key={font} value={font}>
                          {font}
                        </option>
                      ),
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Page template
                  </label>
                  <select
                    value={appearance.template}
                    onChange={(e) =>
                      updateAppearance("template", e.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="modern">Modern</option>
                    <option value="classic">Classic</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={saveAppearance}
                  disabled={savingAppearance}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {savingAppearance ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {savingAppearance ? "Saving..." : "Save appearance"}
                </button>
              </div>
            </div>
          </aside>

          {/* Sections editor */}
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold text-slate-900">Page sections</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Edit content and arrange your sections.
                </p>
              </div>

              <button
                type="button"
                onClick={saveAll}
                disabled={saving}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {saving ? "Saving..." : "Save sections"}
              </button>
            </div>

            {sections.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <LayoutTemplate size={32} className="mx-auto text-slate-400" />
                <h3 className="mt-4 font-semibold text-slate-900">
                  Your page is empty
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Add your first section using the options on the left.
                </p>
              </div>
            )}

            {sections.map((section, index) => (
              <section
                key={section.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      {section.type}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Section {index + 1}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveSection(index, -1)}
                      disabled={index === 0}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      aria-label="Move section up"
                    >
                      <ChevronUp size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() => moveSection(index, 1)}
                      disabled={index === sections.length - 1}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      aria-label="Move section down"
                    >
                      <ChevronDown size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteSection(section)}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      aria-label="Delete section"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Section heading
                    </label>
                    <input
                      value={section.title}
                      onChange={(e) =>
                        updateSection(section.id, {
                          title: e.target.value,
                        })
                      }
                      maxLength={255}
                      className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Description / Content
                    </label>
                    <textarea
                      rows={4}
                      value={section.content?.description || ""}
                      onChange={(e) =>
                        updateSection(section.id, {
                          content: {
                            ...section.content,
                            description: e.target.value,
                          },
                        })
                      }
                      placeholder={`Write your ${section.type} content here...`}
                      className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                </div>
              </section>
            ))}
          </div>
        </div>
      ) : (
        /* Live preview */
        <div
          className="overflow-hidden border border-slate-200 shadow-sm"
          style={{
            backgroundColor: appearance.backgroundColor,
            color: appearance.textColor,
            fontFamily: previewFont,
          }}
        >
          <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
            <Monitor size={17} className="text-slate-500" />
            <span className="text-sm font-medium text-slate-600">
              Live page preview · {appearance.template}
            </span>
          </div>

          <div className="mx-auto max-w-4xl px-6 py-12 sm:px-12">
            <div
              className={`px-6 py-12 text-white sm:px-10 ${previewTemplateClasses[appearance.template]}`}
              style={{ backgroundColor: appearance.primaryColor }}
            >
              <p className="text-sm font-semibold uppercase tracking-widest opacity-75">
                {event.category || "Featured Event"}
              </p>

              <h1 className="mt-4 text-3xl font-bold sm:text-5xl">
                {event.name}
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-7 opacity-85">
                {event.description || "Event description will appear here."}
              </p>

              <div className="mt-6 flex flex-wrap gap-4 text-sm opacity-85">
                {event.startAt && (
                  <span>
                    {new Date(event.startAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                )}

                {event.venue && <span>{event.venue}</span>}
              </div>

              <button
                type="button"
                className="mt-7 rounded-lg bg-white px-5 py-3 text-sm font-semibold"
                style={{ color: appearance.primaryColor }}
              >
                Register now
              </button>
            </div>

            <div className="space-y-10 py-10">
              {sections.map((section) => (
                <section
                  key={section.id}
                  className={`p-5 ${previewTemplateClasses[appearance.template]}`}
                >
                  <h2
                    className="text-2xl font-bold"
                    style={{ color: appearance.primaryColor }}
                  >
                    {section.title}
                  </h2>

                  <div className="mt-4 whitespace-pre-wrap text-sm leading-7">
                    {section.content?.description ||
                      `Your ${section.type} content will appear here.`}
                  </div>
                </section>
              ))}

              {sections.length === 0 && (
                <p className="py-10 text-center text-sm opacity-60">
                  Add sections in the editor to see them here.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
