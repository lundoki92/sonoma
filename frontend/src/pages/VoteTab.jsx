
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import Header from "../components/common/Header";
import BottomNav from "../components/common/BottomNav";
import { useAuth } from "../context/AuthContext.jsx";
import "./VoteTab.css";

export default function VoteTab() {
  const { id, code } = useParams();
  const { user } = useAuth();

  // A host uses the playlist ID, while a guest uses the invitation code.
  const isGuest = Boolean(code);
  const identifier = isGuest ? code : id;

  const [playlist, setPlaylist] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingTracks, setPendingTracks] = useState([]);

  const pseudo = isGuest
    ? localStorage.getItem("guest_name") ?? ""
    : user?.username;

  // Load the playlist and the tracks available for voting.
  useEffect(() => {
    let cancelled = false;

    async function loadVotingTracks() {
      setLoading(true);
      setError("");

      try {
        const playlistUrl = isGuest
          ? `/api/invite/${code}`
          : `/api/playlists/${id}`;

        const votingTracksUrl = isGuest
          ? `/api/invite/${code}/voting-tracks`
          : `/api/playlists/${id}/voting-tracks`;

        const [playlistResponse, tracksResponse] = await Promise.all([
          fetch(playlistUrl),
          fetch(votingTracksUrl),
        ]);

        if (!playlistResponse.ok || !tracksResponse.ok) {
          throw new Error("Impossible de charger les morceaux à voter");
        }

        const playlistData = await playlistResponse.json();
        const tracksData = await tracksResponse.json();

        if (!cancelled) {
          setPlaylist(playlistData);
          setTracks(tracksData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadVotingTracks();

    return () => {
      cancelled = true;
    };
  }, [id, code, isGuest]);

  // Add or remove the current participant's vote for a track.
  async function toggleVote(trackId) {
    if (pendingTracks.includes(trackId)) {
      return;
    }

    setError("");
    setPendingTracks((previous) => [...previous, trackId]);

    try {
      const url = isGuest
        ? `/api/invite/${code}/tracks/${trackId}/vote`
        : `/api/playlists/${id}/tracks/${trackId}/vote`;

      const response = await fetch(url, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || "Impossible d'enregistrer ton vote"
        );
      }

      setTracks((previousTracks) =>
        previousTracks.map((track) =>
          track.id === trackId
            ? { ...track, voted: data.voted }
            : track
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setPendingTracks((previous) =>
        previous.filter((id) => id !== trackId)
      );
    }
  }

  if (loading) {
    return (
      <main className="playlist-page">
        <p className="app-status">Chargement des morceaux à voter...</p>
      </main>
    );
  }

  if (!playlist) {
    return (
      <main className="playlist-page">
        <p className="app-status">
          {error || "Soirée introuvable"}
        </p>
      </main>
    );
  }

  const votedCount = tracks.filter((track) => track.voted).length;

  return (
    <div className="playlist-page">
      <Header
        variant={isGuest ? "guest" : "default"}
        sessionTitle={playlist.name}
        userPseudo={pseudo}
        backTo={isGuest ? `/join/${code}` : "/login"}
      />

      <main className="playlist-content playlist-content--with-nav">
        <div className="vote-container">
          <div className="vote-header">
            <h2>Le grand vote</h2>
            <p>
              Tu as voté pour {votedCount} morceau
              {votedCount > 1 ? "x" : ""} sur {tracks.length}.
            </p>
          </div>

          {error && (
            <p className="app-error" role="alert">
              {error}
            </p>
          )}

          {/* Grille des morceaux */}
          {tracks.length === 0 ? (
            <p className="app-status">
              Aucun morceau n'a encore été soumis au vote.
            </p>
          ) : (
            <div className="tracks-grid">
              {tracks.map((track) => {
                const isPending = pendingTracks.includes(track.id);

                return (
                  <div key={track.id} className="track-card">
                    <div className="track-cover-placeholder">
                      {track.image_url ? (
                        <img
                          src={track.image_url}
                          alt={`Pochette de ${track.title}`}
                        />
                      ) : (
                        <span>Pochette</span>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleVote(track.id)}
                        className={`heart-btn ${track.voted ? "voted" : ""}`}
                        disabled={isPending}
                        aria-label={
                          track.voted
                            ? `Retirer mon vote pour ${track.title}`
                            : `Voter pour ${track.title}`
                        }
                        aria-pressed={Boolean(track.voted)}
                      >
                        ♥
                      </button>
                    </div>

                    <div className="track-details">
                      <h3 className="track-title">{track.title}</h3>
                      <p className="track-artist">{track.artist}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <BottomNav
        playlistId={playlist.id}
        inviteCode={isGuest ? code : undefined}
      />
    </div>
  );
}
