
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

const SpotifyPlayerContext = createContext(null);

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

export function SpotifyPlayerProvider({ active, children }) {
  const playerRef = useRef(null);
  const deviceIdRef = useRef(null);
  const tracksRef = useRef([]);
  const onTrackChangeRef = useRef(null);

  const [tracks, setTracks] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playerError, setPlayerError] = useState("");

  useEffect(() => {
    tracksRef.current = tracks;

    if (currentIndex >= tracks.length) {
      setCurrentIndex(0);
    }
  }, [tracks, currentIndex]);

  useEffect(() => {
    onTrackChangeRef.current?.(currentIndex);
  }, [currentIndex]);

  // Initialisation du SDK uniquement sur les routes playlist de l'hôte
  useEffect(() => {
    if (!active) return;

    let cancelled = false;

    const previousCallback = window.onSpotifyWebPlaybackSDKReady;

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
        if (cancelled) return;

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
        setPlayerError(message);
      });

      player.addListener("authentication_error", ({ message }) => {
        setPlayerError(message);
      });

      player.addListener("account_error", ({ message }) => {
        setPlayerError(
          message || "Un compte Spotify Premium est nécessaire."
        );
      });

      player.addListener("playback_error", ({ message }) => {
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

      setIsReady(false);
      setIsPlaying(false);
    };
  }, [active]);

  // Synchroniser la progression de lecture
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
        // Une erreur ponctuelle ne doit pas interrompre le lecteur.
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [isReady]);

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

      if (player.activateElement) {
        await player.activateElement();
      }

      const token = await getSpotifyToken();

      if (
        playerRef.current !== player ||
        deviceIdRef.current !== deviceId
      ) {
        throw new Error(
          "Le lecteur Spotify a changé. Réessaie dans quelques secondes."
        );
      }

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

  function playNext() {
    if (tracksRef.current.length < 2) return;

    const nextIndex =
      (currentIndex + 1) % tracksRef.current.length;

    playTrack(nextIndex);
  }

    const setOnTrackChange = useCallback((callback) => {
        onTrackChangeRef.current = callback;
    }, []);

  const value = {
    tracks,
    setTracks,
    currentIndex,
    setCurrentIndex,
    setOnTrackChange,
    isReady,
    isPlaying,
    position,
    duration,
    playerError,
    togglePlayback,
    playNext,
  };

  return (
    <SpotifyPlayerContext.Provider value={value}>
      {children}
    </SpotifyPlayerContext.Provider>
  );
}

export function useSpotifyPlayer() {
  const context = useContext(SpotifyPlayerContext);

  if (!context) {
    throw new Error(
      "useSpotifyPlayer doit être utilisé dans SpotifyPlayerProvider."
    );
  }

  return context;
}
