import { useState } from "react";
import "./DashboardPlaylistsCard.css";
import { Link } from "react-router";

const STATUS = {
  preparing: { label: "En préparation", className: "preparing" },
  active: { label: "En direct", className: "live" },
  finished: { label: "Terminée", className: "archived" },
};

export default function DashboardPlaylistsCard({ playlist, onDelete }) {
  const { id, name, status, date_time } = playlist;

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const config = STATUS[status] ?? {
    label: "Inconnue",
    className: "unknown",
  };

  const isLive = status === "active";

  const date = new Date(date_time).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  async function handleDelete(event) {
    event.stopPropagation();

    const confirmed = window.confirm(
      `Veux-tu vraiment supprimer la playlist "${name}" ?`
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      const response = await fetch(`/api/playlists/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Impossible de supprimer la playlist.");
      }

      onDelete?.(id);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <article className={`dashboard-playlist-card card-${config.className}`}>
    <Link to={`/playlist/${id}`} className="playlist-card-link">
      {isLive && (
        <div className="card-header">
          <span className="badge badge-live">{config.label}</span>
        </div>
      )}

      <div className="card-body">
        <div className="card-info">
          <div className="card-title-row">
            <h3 className="card-title">{name}</h3>

            {!isLive && (
              <span className={`badge badge-${config.className}`}>
                {config.label}
              </span>
            )}
          </div>

          <p className="card-subtitle">{date}</p>
        </div>

        {isLive && (
          <span className="arrow-btn" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </span>
        )}
      </div>
    </Link>

    <button
      type="button"
      className="delete-playlist-btn"
      onClick={handleDelete}
      disabled={deleting}
      aria-label="Supprimer la playlist"
      title="Supprimer la playlist"
    >
      {deleting ? "..." : "🗑️"}
    </button>

    {error && <p className="delete-error">{error}</p>}
  </article>
  );
}