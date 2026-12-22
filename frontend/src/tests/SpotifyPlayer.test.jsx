import { render, screen, fireEvent } from "@testing-library/react";
import { describe, test, expect, beforeEach, vi } from "vitest";

import SpotifyPlayer from "../components/SpotifyPlayer";

const mocks = vi.hoisted(() => ({
  useSpotifyPlayer: vi.fn(),
  togglePlayback: vi.fn(),
  playNext: vi.fn(),
  setTracks: vi.fn(),
  setOnTrackChange: vi.fn(),
}));

vi.mock("../context/SpotifyPlayerContext.jsx", () => ({
  useSpotifyPlayer: mocks.useSpotifyPlayer,
}));

describe("SpotifyPlayer", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.useSpotifyPlayer.mockReturnValue({
      tracks: [
        {
          id: 1,
          title: "Blinding Lights",
          artist: "The Weeknd",
          image_url: "https://example.com/image.jpg",
          duration_ms: 200000,
        },
        {
          id: 2,
          title: "One More Time",
          artist: "Daft Punk",
          image_url: null,
          duration_ms: 300000,
        },
      ],
      setTracks: mocks.setTracks,
      currentIndex: 0,
      setOnTrackChange: mocks.setOnTrackChange,
      isReady: true,
      isPlaying: false,
      position: 60000,
      duration: 200000,
      playerError: null,
      togglePlayback: mocks.togglePlayback,
      playNext: mocks.playNext,
    });
  });

  test("should display the empty message when there are no tracks", () => {
    mocks.useSpotifyPlayer.mockReturnValue({
      tracks: [],
      setTracks: mocks.setTracks,
      currentIndex: 0,
      setOnTrackChange: mocks.setOnTrackChange,
      isReady: false,
      isPlaying: false,
      position: 0,
      duration: 0,
      playerError: null,
      togglePlayback: mocks.togglePlayback,
      playNext: mocks.playNext,
    });

    render(<SpotifyPlayer tracks={[]} />);

    expect(
      screen.getByText("Ajoute des morceaux pour commencer la soirée.")
    ).toBeInTheDocument();
  });

  test("should display the current track information", () => {
    render(<SpotifyPlayer tracks={[]} />);

    expect(screen.getByText("Blinding Lights")).toBeInTheDocument();
    expect(screen.getByText("The Weeknd")).toBeInTheDocument();
    expect(screen.getByText("EN ÉCOUTE")).toBeInTheDocument();
  });

  test("should display the current track cover", () => {
    render(<SpotifyPlayer tracks={[]} />);

    expect(screen.getByAltText("Pochette de Blinding Lights")).toHaveAttribute(
      "src",
      "https://example.com/image.jpg"
    );
  });

  test("should display the track counter", () => {
    render(<SpotifyPlayer tracks={[]} />);

    expect(screen.getByText("01/02")).toBeInTheDocument();
  });

  test("should display the playback progress", () => {
    render(<SpotifyPlayer tracks={[]} />);

    expect(screen.getByText("1:00")).toBeInTheDocument();
    expect(screen.getByText("3:20")).toBeInTheDocument();
  });

  test("should call togglePlayback when clicking the play button", () => {
    render(<SpotifyPlayer tracks={[]} />);

    fireEvent.click(screen.getByRole("button", { name: "Lire" }));

    expect(mocks.togglePlayback).toHaveBeenCalledTimes(1);
  });

  test("should display pause label when music is playing", () => {
    mocks.useSpotifyPlayer.mockReturnValue({
      ...mocks.useSpotifyPlayer(),
      isPlaying: true,
    });

    render(<SpotifyPlayer tracks={[]} />);

    expect(
      screen.getByRole("button", { name: "Mettre en pause" })
    ).toBeInTheDocument();
  });

  test("should call playNext when clicking the next button", () => {
    render(<SpotifyPlayer tracks={[]} />);

    fireEvent.click(screen.getByRole("button", { name: "Morceau suivant" }));

    expect(mocks.playNext).toHaveBeenCalledTimes(1);
  });

  test("should disable controls when the player is not ready", () => {
    mocks.useSpotifyPlayer.mockReturnValue({
      ...mocks.useSpotifyPlayer(),
      isReady: false,
    });

    render(<SpotifyPlayer tracks={[]} />);

    expect(screen.getByRole("button", { name: "Lire" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Morceau suivant" })
    ).toBeDisabled();

    expect(
      screen.getByText("Connexion au lecteur Spotify...")
    ).toBeInTheDocument();
  });

  test("should disable next button when there is only one track", () => {
    mocks.useSpotifyPlayer.mockReturnValue({
      ...mocks.useSpotifyPlayer(),
      tracks: [mocks.useSpotifyPlayer().tracks[0]],
    });

    render(<SpotifyPlayer tracks={[]} />);

    expect(
      screen.getByRole("button", { name: "Morceau suivant" })
    ).toBeDisabled();
  });

  test("should display player errors", () => {
    mocks.useSpotifyPlayer.mockReturnValue({
      ...mocks.useSpotifyPlayer(),
      playerError: "Spotify connection failed",
    });

    render(<SpotifyPlayer tracks={[]} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Spotify connection failed"
    );
  });

  test("should pass tracks to the context", () => {
    const tracks = [
      { id: 1, title: "Blinding Lights", artist: "The Weeknd" },
    ];

    render(<SpotifyPlayer tracks={tracks} />);

    expect(mocks.setTracks).toHaveBeenCalledWith(tracks);
  });
});