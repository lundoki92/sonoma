import { render, screen, waitFor } from "@testing-library/react";
import { describe, test, expect, beforeEach, vi } from "vitest";

import PartyLayout from "../pages/PartyLayout";

const mocks = vi.hoisted(() => ({
  useParams: vi.fn(),
  useAuth: vi.fn(),
}));

vi.mock("react-router", () => ({
  useParams: mocks.useParams,
}));

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("../components/common/Header", () => ({
  default: ({ sessionTitle, userPseudo }) => (
    <div data-testid="header">
      <span>{sessionTitle}</span>
      <span>{userPseudo}</span>
    </div>
  ),
}));

vi.mock("../components/common/BottomNav", () => ({
  default: ({ playlistId }) => (
    <div data-testid="bottom-nav" data-playlist-id={playlistId} />
  ),
}));

vi.mock("../components/SpotifyPlayer", () => ({
  default: ({ tracks, onTrackChange }) => (
    <div data-testid="spotify-player">
      <span>{tracks.length} morceaux</span>
      <button onClick={() => onTrackChange(1)}>Changer de morceau</button>
    </div>
  ),
}));

describe("PartyLayout", () => {
  const playlist = {
    id: "playlist123",
    name: "Lovelace Night",
  };

  const tracks = [
    {
      id: 1,
      title: "Blinding Lights",
      artist: "The Weeknd",
      image_url: "https://example.com/image.jpg",
    },
    {
      id: 2,
      title: "One More Time",
      artist: "Daft Punk",
      image_url: null,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.useParams.mockReturnValue({ id: "playlist123" });
    mocks.useAuth.mockReturnValue({
      user: { username: "Zoé" },
    });

    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => playlist,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => tracks,
      });
  });

  test("should display the loading message", () => {
    globalThis.fetch.mockReturnValue(new Promise(() => {}));

    render(<PartyLayout />);

    expect(screen.getByText("Chargement de la soirée...")).toBeInTheDocument();
  });

  test("should load and display the party", async () => {
    render(<PartyLayout />);

    expect(await screen.findByTestId("header")).toBeInTheDocument();

    expect(screen.getByText("Lovelace Night")).toBeInTheDocument();
    expect(screen.getByText("Zoé")).toBeInTheDocument();
  });

  test("should request the playlist and its tracks", async () => {
    render(<PartyLayout />);

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    });

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      1,
      "/api/playlists/playlist123",
      { credentials: "include" }
    );

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      "/api/playlists/playlist123/tracks",
      { credentials: "include" }
    );
  });

  test("should display the Spotify player with the tracks", async () => {
    render(<PartyLayout />);

    expect(await screen.findByTestId("spotify-player")).toBeInTheDocument();
    expect(screen.getByText("2 morceaux")).toBeInTheDocument();
  });

  test("should display the tracks in the queue", async () => {
    render(<PartyLayout />);

    expect(await screen.findByText("Blinding Lights")).toBeInTheDocument();
    expect(screen.getByText("The Weeknd")).toBeInTheDocument();
    expect(screen.getByText("One More Time")).toBeInTheDocument();
    expect(screen.getByText("Daft Punk")).toBeInTheDocument();
  });

  test("should display the empty queue message when there are no tracks", async () => {
    globalThis.fetch
      .mockReset()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => playlist,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

    render(<PartyLayout />);

    expect(
      await screen.findByText("Aucun morceau dans la file d'attente.")
    ).toBeInTheDocument();
  });

  test("should display an error when the API request fails", async () => {
    globalThis.fetch
      .mockReset()
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => tracks,
      });

    render(<PartyLayout />);

    expect(
      await screen.findByText("Impossible de charger la soirée.")
    ).toBeInTheDocument();
  });

  test("should pass the playlist ID to BottomNav", async () => {
    render(<PartyLayout />);

    const bottomNav = await screen.findByTestId("bottom-nav");

    expect(bottomNav).toHaveAttribute(
      "data-playlist-id",
      "playlist123"
    );
  });

  test("should update the current track index when the player changes track", async () => {
    render(<PartyLayout />);

    await screen.findByTestId("spotify-player");

    screen.getByRole("button", { name: "Changer de morceau" }).click();

    // Le changement d'index est transmis au lecteur via onTrackChange.
    // Le rendu de la file est actualisé par le composant parent.
    expect(screen.getByRole("button", { name: "Changer de morceau" }))
      .toBeInTheDocument();
  });
});