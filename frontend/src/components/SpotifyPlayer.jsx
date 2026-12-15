
import { useEffect, useState } from "react";
import { getSpotifyAccessToken } from "../api/spotify.js";

function SpotifyPlayer({ tracks }) {
  const [player, setPlayer] = useState(null);
  const [deviceId, setDeviceId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let spotifyPlayer;

    async function initializePlayer() {
      try {
        const initialToken = await getSpotifyAccessToken();

        const waitForSDK = () =>
          new Promise((resolve) => {
            if (window.Spotify) {
              resolve();
            } else {
              window.onSpotifyWebPlaybackSDKReady = resolve;
            }
          });

        await waitForSDK();

        spotifyPlayer = new window.Spotify.Player({
          name: "Sonoma Player",

          getOAuthToken: async (callback) => {
            const token = await getSpotifyAccessToken();
            callback(token);
          },

          volume: 0.5,
        });

        spotifyPlayer.addListener(
          "ready",
          ({ device_id }) => {
            setDeviceId(device_id);
          }
        );

        spotifyPlayer.addListener(
          "authentication_error",
          ({ message }) => {
            setError(message);
          }
        );

        await spotifyPlayer.connect();

        setPlayer(spotifyPlayer);
      } catch (err) {
        setError(err.message);
      }
    }

    initializePlayer();

    return () => {
      spotifyPlayer?.disconnect();
    };
  }, []);

  async function playPlaylist() {
    try {
      if (!deviceId) {
        throw new Error("Lecteur Spotify indisponible");
      }

      const token = await getSpotifyAccessToken();

      const uris = tracks.map(
        (track) => track.spotify_uri
      );

      const response = await fetch(
        `https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ uris }),
        }
      );

      if (!response.ok) {
        throw new Error("Impossible de lancer la musique");
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <button
        type="button"
        onClick={playPlaylist}
        disabled={!player || !deviceId || !tracks.length}
      >
        ▶ Écouter ma playlist
      </button>

      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export default SpotifyPlayer;
