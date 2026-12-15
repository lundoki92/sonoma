
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

import Header from "../components/common/Header";
import BottomNav from "../components/common/BottomNav";
import SpotifyPlayer from "../components/SpotifyPlayer";

import "./PartyLayout.css";

export default function PartyLayout() {
  const { id: playlistId } = useParams();
  const { user } = useAuth();

  const [playlist, setPlaylist] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Retrieve the playlist and its tracks
  useEffect(() => {
    let cancelled = false;

    async function fetchParty() {
      try {
        setLoading(true);
        setError("");

        const [playlistResponse, tracksResponse] = await Promise.all([
          fetch(`/api/playlists/${playlistId}`, {
            credentials: "include",
          }),
          fetch(`/api/playlists/${playlistId}/tracks`, {
            credentials: "include",
          }),
        ]);

        if (!playlistResponse.ok || !tracksResponse.ok) {
          throw new Error("Impossible de charger la soirée.");
        }

        const playlistData = await playlistResponse.json();
        const tracksData = await tracksResponse.json();

        if (!cancelled) {
          setPlaylist(playlistData);
          setTracks(tracksData);
          setCurrentTrackIndex(0);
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

    fetchParty();

    return () => {
      cancelled = true;
    };
  }, [playlistId]);

  const currentTrack = tracks[currentTrackIndex] ?? null;

  if (loading) {
    return (
      <div className="party-layout">
        <p className="party-message">Chargement de la soirée...</p>
      </div>
    );
  }

  if (error || !playlist) {
    return (
      <div className="party-layout">
        <p className="party-message party-message--error">
          {error || "Soirée introuvable"}
        </p>
      </div>
    );
  }

  return (
    <div className="party-layout">

      {/* HEADER EXISTANT */}
      <Header
        sessionTitle={playlist.name}
        userPseudo={user?.username}
      />

      <main className="party-content">

        {/* SPOTIFY PLAYER */}
        <section className="player-section">
          <SpotifyPlayer
            tracks={tracks}
            onTrackChange={setCurrentTrackIndex}
          />
        </section>

        {/* QUEUE */}
        <section className="queue-section">

          <div className="queue-heading">
            <h2>File d'attente</h2>
            <span>{tracks.length.toString().padStart(2, "0")} titres</span>
          </div>

          {tracks.length === 0 ? (
            <p className="queue-empty">
              Aucun morceau dans la file d'attente.
            </p>
          ) : (
            <ul className="queue-list">
              {tracks.map((track, index) => {
                const isCurrent = index === currentTrackIndex;

                return (
                  <li
                    key={track.id}
                    className={`queue-item ${
                      isCurrent ? "queue-item--active" : ""
                    }`}
                  >
                    <span className="queue-number">
                      {isCurrent ? (
                        <i className="fa-solid fa-volume-high"></i>
                      ) : (
                        index + 1
                      )}
                    </span>

                    {track.image_url ? (
                      <img
                        className="queue-cover"
                        src={track.image_url}
                        alt=""
                      />
                    ) : (
                      <div className="queue-cover queue-cover--empty">
                        <i className="fa-solid fa-music"></i>
                      </div>
                    )}

                    <div className="queue-track-info">
                      <strong>{track.title}</strong>
                      <span>{track.artist}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

      </main>

      {/* BOTTOM NAV EXISTANTE */}
      <BottomNav playlistId={playlistId} />

    </div>
  );
}
