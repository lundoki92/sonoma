
import "./App.css";
import { Routes, Route, useLocation } from "react-router";

import CreatePlaylist from "./pages/CreatePlaylist.jsx";
import HomeAdmin from "./pages/HomeAdmin.jsx";
import PlaylistPage from "./pages/Playlist.jsx";
import VoteTab from "./pages/VoteTab.jsx";
import { Login } from "./pages/Login.jsx";
import { Register } from "./pages/Register.jsx";
import { ProtectedRoutes } from "./components/ProtectedRoutes.jsx";
import GuestPlaylistPage from "./pages/GuestPlaylist.jsx";
import GuestJoinPage from "./pages/GuestJoin.jsx";
import PartyLayout from "./pages/PartyLayout.jsx";

import { SpotifyPlayerProvider } from "./context/SpotifyPlayerContext.jsx";

export default function App() {
  const location = useLocation();

  // Le provider reste actif sur toutes les pages de la playlist de l'hôte.
  const playlistMatch = location.pathname.match(/^\/playlist\/([^/]+)/);
  const playlistId = playlistMatch?.[1] ?? null;

  return (
    <SpotifyPlayerProvider
      key={playlistId || "inactive"}
      active={Boolean(playlistId)}
    >
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />

        <Route path="/join/:code" element={<GuestJoinPage />} />
        <Route path="/join/:code/playlist" element={<GuestPlaylistPage />} />
        <Route path="/join/:code/vote" element={<VoteTab />} />

        <Route
          path="/createplaylist"
          element={
            <ProtectedRoutes>
              <CreatePlaylist />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/"
          element={
            <ProtectedRoutes>
              <HomeAdmin />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/playlist/:id"
          element={
            <ProtectedRoutes>
              <PlaylistPage />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/playlist/:id/vote"
          element={
            <ProtectedRoutes>
              <VoteTab />
            </ProtectedRoutes>
          }
        />

        <Route
          path="/playlist/:id/listen"
          element={
            <ProtectedRoutes>
              <PartyLayout />
            </ProtectedRoutes>
          }
        />
      </Routes>
    </SpotifyPlayerProvider>
  );
}
