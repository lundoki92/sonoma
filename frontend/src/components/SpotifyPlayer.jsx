
import { useEffect } from "react";
import { useSpotifyPlayer } from "../context/SpotifyPlayerContext.jsx";
import "./SpotifyPlayer.css";

function formatTime(milliseconds = 0) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

export default function SpotifyPlayer({
  tracks = [],
  onTrackChange,
}) {
  const {
    tracks: savedTracks,
    setTracks,
    currentIndex,
    setOnTrackChange,
    isReady,
    isPlaying,
    position,
    duration,
    playerError,
    togglePlayback,
    playNext,
  } = useSpotifyPlayer();

  // Transmettre les morceaux au lecteur persistant
  useEffect(() => {
    setTracks(tracks);
  }, [tracks, setTracks]);

    useEffect(() => {
    setOnTrackChange(onTrackChange);
    onTrackChange?.(currentIndex);

    return () => setOnTrackChange(null);
    }, [onTrackChange, setOnTrackChange, currentIndex]);

  const currentTrack = savedTracks[currentIndex] ?? null;

  if (!currentTrack) {
    return (
      <div className="spotify-player spotify-player--empty">
        <i className="fa-solid fa-music"></i>
        <p>Ajoute des morceaux pour commencer la soirée.</p>
      </div>
    );
  }

  const progress =
    duration > 0
      ? Math.min((position / duration) * 100, 100)
      : 0;

  return (
    <div className="spotify-player">
      <div className="player-top">
        <span className="playing-label">
          <i className="fa-solid fa-wave-square"></i>
          EN ÉCOUTE
        </span>

        <span className="track-counter">
          {String(currentIndex + 1).padStart(2, "0")}/
          {String(savedTracks.length).padStart(2, "0")}
        </span>
      </div>

      {currentTrack.image_url ? (
        <img
          className="player-cover"
          src={currentTrack.image_url}
          alt={`Pochette de ${currentTrack.title}`}
        />
      ) : (
        <div className="player-cover player-cover--empty">
          <i className="fa-solid fa-music"></i>
        </div>
      )}

      <div className="player-track-info">
        <h2>{currentTrack.title}</h2>
        <p>{currentTrack.artist}</p>
      </div>

      <div className="player-progress">
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="progress-times">
          <span>{formatTime(position)}</span>
          <span>
            {formatTime(duration || currentTrack.duration_ms || 0)}
          </span>
        </div>
      </div>

      <div className="player-controls">
        <button
          type="button"
          className="play-button"
          onClick={togglePlayback}
          disabled={!isReady}
          aria-label={isPlaying ? "Mettre en pause" : "Lire"}
        >
          <i
            className={`fa-solid ${
              isPlaying ? "fa-pause" : "fa-play"
            }`}
          ></i>
        </button>

        <button
          type="button"
          className="next-button"
          onClick={playNext}
          disabled={!isReady || savedTracks.length < 2}
          aria-label="Morceau suivant"
        >
          <i className="fa-solid fa-forward-step"></i>
        </button>
      </div>

      {!isReady && (
        <p className="player-status">
          Connexion au lecteur Spotify...
        </p>
      )}

      {playerError && (
        <p className="player-error" role="alert">
          {playerError}
        </p>
      )}
    </div>
  );
}
