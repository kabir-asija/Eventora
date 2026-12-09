
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PublishEventButton({ eventId, status }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const isPublished = status === "published";

  async function handleToggle() {
    setLoading(true);

    try {
      const response = await fetch(
        `/api/events/${eventId}/publish`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: isPublished ? "draft" : "published",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not update event.");
      }

      router.refresh();
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading || status === "cancelled"}
      className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
        isPublished
          ? "bg-amber-600 hover:bg-amber-700"
          : "bg-emerald-600 hover:bg-emerald-700"
      }`}
    >
      {loading
        ? "Please wait..."
        : isPublished
          ? "Unpublish Event"
          : "Publish Event"}
    </button>
  );
}
