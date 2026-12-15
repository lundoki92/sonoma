
import { useEffect, useRef, useState } from "react";
import "./SpotifyPlayer.css";

function formatTime(milliseconds = 0) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

async function getSpotifyToken() {
  const response = await fetch("/api/spotify/access-token", {
    credentials: "include",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok || !data.accessToken) {
    throw new Error(
      data.error || "Impossible de récupérer ton token Spotify."
    );
  }

  return data.accessToken;
}

export default function SpotifyPlayer({
  tracks = [],
  onTrackChange,
}) {
  const playerRef = useRef(null);
  const deviceIdRef = useRef(null);
  const tracksRef = useRef(tracks);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playerError, setPlayerError] = useState("");

  const currentTrack = tracks[currentIndex] ?? null;

  // Garder les derniers morceaux accessibles au SDK
  useEffect(() => {
    tracksRef.current = tracks;

    if (currentIndex >= tracks.length) {
      setCurrentIndex(0);
    }
  }, [tracks, currentIndex]);

  // Informer PartyLayout du morceau sélectionné
  useEffect(() => {
    onTrackChange?.(currentIndex);
  }, [currentIndex, onTrackChange]);

  // Charger et initialiser Spotify Web Playback SDK
  useEffect(() => {
    let cancelled = false;

    const previousCallback =
      window.onSpotifyWebPlaybackSDKReady;

    function initializePlayer() {
      if (
        cancelled ||
        !window.Spotify ||
        playerRef.current
      ) {
        return;
      }

      const player = new window.Spotify.Player({
        name: "Sonoma",
        volume: 0.7,

        getOAuthToken: async (callback) => {
          try {
            const token = await getSpotifyToken();
            callback(token);
          } catch (error) {
            setPlayerError(error.message);
          }
        },
      });

      player.addListener("ready", ({ device_id }) => {
        console.log("Spotify READY :", device_id);

        deviceIdRef.current = device_id;
        setIsReady(true);
        setPlayerError("");
      });

      player.addListener("not_ready", ({ device_id }) => {
        console.warn("Spotify NOT READY :", device_id);

        if (deviceIdRef.current === device_id) {
          deviceIdRef.current = null;
          setIsReady(false);
          setIsPlaying(false);
        }
      });

      player.addListener("player_state_changed", (state) => {
        if (!state) return;

        setIsPlaying(!state.paused);
        setPosition(state.position);
        setDuration(state.duration);

        const uri = state.track_window?.current_track?.uri;

        if (uri) {
          const index = tracksRef.current.findIndex(
            (track) => track.spotify_uri === uri
          );

          if (index !== -1) {
            setCurrentIndex(index);
          }
        }
      });

      player.addListener("initialization_error", ({ message }) => {
        console.error("Spotify initialization error :", message);
        setPlayerError(message);
      });

      player.addListener("authentication_error", ({ message }) => {
        console.error("Spotify authentication error :", message);
        setPlayerError(message);
      });

      player.addListener("account_error", ({ message }) => {
        console.error("Spotify account error :", message);

        setPlayerError(
          message || "Un compte Spotify Premium est nécessaire."
        );
      });

      player.addListener("playback_error", ({ message }) => {
        console.error("Spotify playback error :", message);
        setPlayerError(message);
      });

      playerRef.current = player;

      player.connect().then((connected) => {
        if (!connected && !cancelled) {
          setPlayerError(
            "Impossible de connecter le lecteur Spotify."
          );
        }
      }).catch((error) => {
        if (!cancelled) {
          setPlayerError(error.message);
        }
      });
    }

    // Le SDK est déjà disponible
    if (window.Spotify) {
      initializePlayer();
    } else {
      window.onSpotifyWebPlaybackSDKReady = initializePlayer;

      let script = document.querySelector(
        'script[src="https://sdk.scdn.co/spotify-player.js"]'
      );

      if (!script) {
        script = document.createElement("script");
        script.src = "https://sdk.scdn.co/spotify-player.js";
        script.async = true;

        script.onerror = () => {
          if (!cancelled) {
            setPlayerError(
              "Impossible de charger le SDK Spotify."
            );
          }
        };

        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;

      if (
        window.onSpotifyWebPlaybackSDKReady === initializePlayer
      ) {
        window.onSpotifyWebPlaybackSDKReady = previousCallback;
      }

      playerRef.current?.disconnect();
      playerRef.current = null;
      deviceIdRef.current = null;
    };
  }, []);

  // Actualiser la progression pendant la lecture
  useEffect(() => {
    if (!isReady || !playerRef.current) return;

    const interval = window.setInterval(async () => {
      try {
        const state = await playerRef.current?.getCurrentState();

        if (state) {
          setPosition(state.position);
          setDuration(state.duration);
          setIsPlaying(!state.paused);
        }
      } catch {
        // Une erreur ponctuelle de synchronisation
        // n'interrompt pas le lecteur.
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [isReady]);

  // Lancer un morceau précis
  async function playTrack(index) {
    const track = tracksRef.current[index];
    const player = playerRef.current;
    const deviceId = deviceIdRef.current;

    if (!track?.spotify_uri) {
      setPlayerError("Ce morceau ne possède pas de Spotify URI.");
      return;
    }

    if (!player || !deviceId || !isReady) {
      setPlayerError("Le lecteur Spotify n'est pas encore prêt.");
      return;
    }

    try {
      setPlayerError("");

      // Activer le lecteur directement depuis le clic
      const activation = player.activateElement();

      await activation;

      const token = await getSpotifyToken();

      // Vérifier que Spotify connaît toujours notre appareil
      const devicesResponse = await fetch(
        "https://api.spotify.com/v1/me/player/devices",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const devicesData = await devicesResponse.json();

      if (!devicesResponse.ok) {
        throw new Error(
          devicesData.error?.message ||
          "Impossible de vérifier les appareils Spotify."
        );
      }

      console.log(
        "Appareils Spotify disponibles :",
        devicesData.devices
      );

      // Vérifier que le lecteur n'a pas changé entre-temps
      if (
        playerRef.current !== player ||
        deviceIdRef.current !== deviceId
      ) {
        throw new Error(
          "Le lecteur Spotify a changé. Réessaie dans quelques secondes."
        );
      }

      const deviceExists = devicesData.devices?.some(
        (device) => device.id === deviceId
      );

      if (!deviceExists) {
        throw new Error(
          "Spotify ne reconnaît plus le lecteur Sonoma. " +
          "Attends sa reconnexion avant de relancer la musique."
        );
      }

      // Envoyer la commande de lecture à Spotify
      const response = await fetch(
        `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            uris: [track.spotify_uri],
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        console.error("Erreur Spotify play :", errorData);

        throw new Error(
          errorData.error?.message ||
          "Spotify n'a pas réussi à lancer ce morceau."
        );
      }

      setCurrentIndex(index);
    } catch (error) {
      console.error("Erreur lecture Spotify :", error);
      setPlayerError(error.message);
    }
  }

  // Lecture / pause
  async function togglePlayback() {
    if (!playerRef.current || !isReady) {
      setPlayerError("Le lecteur Spotify n'est pas encore prêt.");
      return;
    }

    try {
      setPlayerError("");

      if (isPlaying) {
        await playerRef.current.pause();
      } else if (position > 0) {
        await playerRef.current.resume();
      } else {
        await playTrack(currentIndex);
      }
    } catch (error) {
      setPlayerError(error.message);
    }
  }

  // Morceau suivant
  function playNext() {
    if (tracksRef.current.length < 2) return;

    const nextIndex =
      (currentIndex + 1) % tracksRef.current.length;

    playTrack(nextIndex);
  }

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
          {String(tracks.length).padStart(2, "0")}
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
          disabled={!isReady || tracks.length < 2}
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
