
import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import Header from "../components/common/Header";
import ExplanationText from "../components/common/ExplanationText";
import Button from "../components/common/Button";
import { Champ } from "../components/Champ.jsx";
import "./Auth.css";
import "./CreatePlaylist.css";

function CreatePlaylist() {

  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [playlist, setPlaylist] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [spotifyConnected, setSpotifyConnected] = useState(false);


  // =====================================================
  // 1. RESTORE PLAYLIST DRAFT AND CHECK SPOTIFY STATUS
  // =====================================================

  useEffect(() => {

    const params = new URLSearchParams(
      window.location.search
    );

    // Check whether Spotify authorization succeeded
    if (params.get("spotify") === "connected") {
      setSpotifyConnected(true);
    }

    if (params.get("spotify") === "error") {
      setError("Spotify connection failed.");
    }

    // Restore the playlist draft
    const savedDraft =
      sessionStorage.getItem("playlistDraft");

    if (savedDraft) {

      try {
        const draft = JSON.parse(savedDraft);

        setName(draft.name ?? "");
        setDateTime(draft.dateTime ?? "");

      } catch {
        sessionStorage.removeItem("playlistDraft");
      }

      sessionStorage.removeItem("playlistDraft");
    }

    // Remove the Spotify parameter from the URL
    if (params.has("spotify")) {
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );
    }

  }, []);


  // =====================================================
  // 2. HANDLE SPOTIFY CONNECTION
  // =====================================================

  function handleSpotifyConnect() {

    // Save the current playlist draft
    sessionStorage.setItem(
      "playlistDraft",
      JSON.stringify({
        name,
        dateTime,
      })
    );

    // Redirect to the backend Spotify connection route
    window.location.assign("/api/spotify/connect");
  }


  // =====================================================
  // 3. HANDLE PLAYLIST CREATION
  // =====================================================

  const handleSubmit = async (event) => {

    event.preventDefault();

    setLoading(true);
    setError("");
    setPlaylist(null);

    try {

      const response = await fetch("/api/playlists", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          date_time: new Date(dateTime).toISOString(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Impossible de créer la soirée"
        );
      }

      setPlaylist(data);
      setName("");
      setDateTime("");

      navigate(`/playlist/${data.id}`);

    } catch (err) {

      console.error("Error creating playlist:", err);
      setError(err.message);

    } finally {
      setLoading(false);
    }
  };


  // =====================================================
  // 4. RENDER THE PAGE
  // =====================================================

  return (
    <div className="creation-layout">

      {/* Shared header */}
      <Header
        variant="creation"
        sessionTitle="Création de soirée"
      />

      <main className="creation-content">

        <div className="creation-intro">
          <ExplanationText
            hasAppTitle={false}
            title="Créer ma soirée"
            text="Donne-lui un nom et choisis quand elle commence."
          />
        </div>

        <form
          className="creation-form"
          onSubmit={handleSubmit}
        >

          <Champ
            id="playlist-name"
            label="Nom de ma soirée"
            type="text"
            placeholder="After work du vendredi"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
          />

          <Champ
            id="playlist-date"
            label="Date de ma soirée"
            type="datetime-local"
            value={dateTime}
            onChange={(event) => setDateTime(event.target.value)}
            required
          />

          {error && (
            <p className="app-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleSpotifyConnect}
            className="spotify-connect-button"
          >
            {spotifyConnected
              ? "✓ Spotify connecté"
              : "Connecter mon compte Spotify"}
          </button>

          <Button
            type="submit"
            disabled={loading}
            text={loading ? "Création..." : "Créer la soirée"}
          />

        </form>

        {playlist && (
          <div className="succes">
            <h2>Soirée créée !</h2>
            <p>Nom : {playlist.name}</p>
            <p>Identifiant : {playlist.id}</p>
            <p>Statut : {playlist.status}</p>
          </div>
        )}

      </main>
    </div>
  );
}

export default CreatePlaylist;
