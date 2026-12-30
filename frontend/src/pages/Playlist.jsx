import { useEffect, useState } from "react";
import { useParams } from "react-router";
import SearchMusic from "../components/SearchMusic";
import Header from "../components/common/Header";
import BottomNav from "../components/common/BottomNav";
import Button from "../components/common/Button";
import { useAuth } from "../context/AuthContext.jsx";
import { PARTY_STATUS } from "../utils/statusLabels.js";
import "./Playlist.css";

function PlaylistPage() {
  // Get the playlist ID from the URL
  const { id } = useParams();
  const { user } = useAuth();

  // Store the playlist information
  const [playlist, setPlaylist] = useState(null);

  // Store the tracks added to the playlist
  const [tracks, setTracks] = useState([]);

  // Store error messages
  const [error, setError] = useState("");

  // Manage the loading state
  const [loading, setLoading] = useState(true);

  // Manage the track submission state
  const [submitting, setSubmitting] = useState(false);

  // Feedback of the invite link copy: idle, done or error
  const [copyState, setCopyState] = useState("idle");

  // Load the playlist and its tracks when the page opens
  useEffect(() => {
    let cancelled = false;

    async function fetchPlaylist() {
      try {
        // Fetch playlist details and tracks simultaneously
        const [playlistResponse, tracksResponse] = await Promise.all([
          fetch(`/api/playlists/${id}`),
          fetch(`/api/playlists/${id}/tracks`),
        ]);

        // Check whether both requests were successful
        if (!playlistResponse.ok || !tracksResponse.ok) {
          throw new Error("Impossible de charger la soirée");
        }

        // Convert the responses into JavaScript objects
        const playlistData = await playlistResponse.json();
        const tracksData = await tracksResponse.json();

        // Update the state only if the component is still active
        if (!cancelled) {
          setPlaylist(playlistData);
          setTracks(tracksData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        // Stop displaying the loading state
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchPlaylist();

    // Prevent state updates after the effect is cleaned up
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Save a Spotify track to the database
  async function handleAddTrack(spotifyTrack) {
    try {
      setError("");
      // Send the selected track to the backend
      const response = await fetch(
        `/api/playlists/${id}/tracks`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            // Get the Spotify track ID
            external_track_id: spotifyTrack.spotifyId,
            spotify_uri: `spotify:track:${spotifyTrack.spotifyId}`,

            // Get the track title and artist
            title: spotifyTrack.title,
            artist: spotifyTrack.artist,

            // Get the album cover
            image_url: spotifyTrack.cover,

            // Get the track duration in milliseconds
            duration_ms: spotifyTrack.durationMs,
          }),
        }
      );

      const data = await response.json();

      // Display an error if the track could not be saved
      if (!response.ok) {
        throw new Error(data.error || "Impossible d'ajouter le morceau");
      }

      // Add the saved track to the displayed list
      setTracks((previousTracks) => [data, ...previousTracks]);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  // Delete a track from the playlist
  async function handleDeleteTrack(trackId) {
    const confirmed = window.confirm(
      "Veux-tu vraiment supprimer ce morceau ?"
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await fetch(
        `/api/playlists/${id}/tracks/${trackId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Impossible de supprimer le morceau"
        );
      }

      // Remove the deleted track from the displayed list
      setTracks((previousTracks) =>
        previousTracks.filter((track) => track.id !== trackId)
      );
    } catch (err) {
      setError(err.message);
    }
  }

  // Submit all proposed tracks belonging to the host.
  async function handleSubmitTracks() {
    try {
      setError("");
      setSubmitting(true);

      // Send all the host's proposed tracks to voting
      const response = await fetch(
        `/api/playlists/${id}/tracks/submit`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      // Display an error if the tracks could not be submitted
      if (!response.ok) {
        throw new Error(
          data.error || "Impossible de soumettre les morceaux au vote"
        );
      }

      // Remove submitted tracks from the proposal list
      const submittedTrackIds = new Set(
        data.map((track) => track.id)
      );

      setTracks((previousTracks) =>
        previousTracks.filter(
          (track) => !submittedTrackIds.has(track.id)
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // Display a loading message while fetching data
  if (loading) {
    return (
      <main className="playlist-page">
        <p className="app-status">Chargement de la soirée...</p>
      </main>
    );
  }

  // Display an error if the playlist cannot be found
  if (!playlist) {
    return (
      <main className="playlist-page">
        <p className="app-status">{error || "Soirée introuvable"}</p>
      </main>
    );
  }

  const status = PARTY_STATUS[playlist.status] ?? {
    label: "Inconnue",
    className: "unknown",
  };

  const date = new Date(playlist.date_time).toLocaleString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const inviteLink = `http://127.0.0.1:5173/join/${playlist.invite_code}`;

  // Copy the invite link, with a fallback when the clipboard is refused.
  async function copyInviteLink() {
    let ok = false;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteLink);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const field = document.createElement("textarea");
        field.value = inviteLink;
        field.setAttribute("readonly", "");
        field.style.position = "absolute";
        field.style.left = "-9999px";
        document.body.appendChild(field);
        field.select();
        ok = document.execCommand("copy");
        document.body.removeChild(field);
      } catch {
        ok = false;
      }
    }

    setCopyState(ok ? "done" : "error");
    window.setTimeout(() => setCopyState("idle"), 2000);
  }

  return (
    <div className="playlist-page">
      <Header sessionTitle={playlist.name} userPseudo={user?.username} />

      <main className="playlist-content playlist-content--with-nav">
        {/* Le nom est déjà dans le header : la page ne garde que l'essentiel. */}
        <div className="app-meta-row">
          <span className={`app-chip status-${status.className}`}>
            {status.label}
          </span>

          <span className="app-chip">{date}</span>

          <span className="app-chip">
            <i className="fa-solid fa-music" aria-hidden="true"></i>
            {tracks.length} morceau{tracks.length > 1 ? "x" : ""}
          </span>
        </div>

        {/* Spotify music search */}
        <section className="playlist-section">
          <h2 className="section-title">Rechercher un morceau</h2>

          <SearchMusic onAddTrack={handleAddTrack} tracks={tracks} />
        </section>

        {/* Display errors when adding or deleting tracks */}
        {error && (
          <p className="app-error" role="alert">
            {error}
          </p>
        )}

        {/* Display tracks already added to the playlist */}
        <section className="playlist-section">
          <h2 className="section-title">
            Morceaux de la soirée
            <span className="section-count">({tracks.length})</span>
          </h2>

          {tracks.length === 0 ? (
            <p className="app-status">Aucun morceau ajouté pour le moment.</p>
          ) : (
            <ul className="track-list">
              {tracks.map((track) => (
                <li className="track-item" key={track.id}>
                  {/* Album cover */}
                  {track.image_url ? (
                    <img className="track-cover" src={track.image_url} alt="" />
                  ) : (
                    <span
                      className="track-cover track-cover--empty"
                      aria-hidden="true"
                    >
                      <i className="fa-solid fa-music"></i>
                    </span>
                  )}

                  {/* Track information */}
                  <div className="track-info">
                    <strong>{track.title}</strong>
                    <span>{track.artist}</span>
                  </div>

                  {/* Delete track button */}
                  {track.status === "proposed" && (
                    <button
                      type="button"
                      className="delete-track-btn"
                      onClick={() => handleDeleteTrack(track.id)}
                      aria-label={`Supprimer ${track.title}`}
                      title="Supprimer ce morceau"
                    >
                      🗑️
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Submit all proposed tracks to voting */}
        <div className="playlist-actions">
          <Button
            text={submitting ? "Soumission en cours..." : "Soumettre au vote"}
            onClick={handleSubmitTracks}
            disabled={submitting}
          />
        </div>

        {/* Invite link */}
        <section className="share-card">
          <div className="share-text">
            <span className="share-label">Lien à partager</span>
            <code className="share-link">{inviteLink}</code>
          </div>

          <button
            type="button"
            className={
              "share-copy" +
              (copyState === "done" ? " is-copied" : "") +
              (copyState === "error" ? " is-error" : "")
            }
            onClick={copyInviteLink}
          >
            {copyState === "done"
              ? "Copié !"
              : copyState === "error"
                ? "Erreur"
                : "Copier"}
          </button>
        </section>
      </main>

      {/* Mêmes onglets que dans l'app de soirée ; routes à venir. */}
      <BottomNav playlistId={playlist.id} />
    </div>
  );
}

export default PlaylistPage;
