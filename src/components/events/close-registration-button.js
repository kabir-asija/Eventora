"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Loader2 } from "lucide-react";

export default function CloseRegistrationButton({ eventId, isClosed }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleClose() {
    const confirmed = window.confirm(
      "Are you sure you want to close registration? Participants will no longer be able to register.",
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/events/${eventId}/close-registration`,
        { method: "PATCH" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not close registration.");
      }

      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (isClosed) {
    return (
      <span className="inline-flex h-10 items-center gap-2 rounded-lg bg-amber-50 px-4 text-sm font-semibold text-amber-700">
        <Lock size={16} />
        Registration closed
      </span>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClose}
        disabled={loading}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Lock size={16} />
        )}
        {loading ? "Closing..." : "Close Registration"}
      </button>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
