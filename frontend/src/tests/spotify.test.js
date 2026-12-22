import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { getSpotifyAccessToken } from "../api/spotify.js";

describe("spotify.js", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("should retrieve the Spotify access token", async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        accessToken: "spotify-access-token",
      }),
    });

    const token = await getSpotifyAccessToken();

    expect(token).toBe("spotify-access-token");
    expect(fetch).toHaveBeenCalledWith(
      "/api/spotify/access-token",
      {
        method: "GET",
        credentials: "include",
      }
    );
  });

  test("should throw an error when the API returns an error", async () => {
    fetch.mockResolvedValue({
      ok: false,
      json: async () => ({
        error: "Spotify connection required",
      }),
    });

    await expect(getSpotifyAccessToken()).rejects.toThrow(
      "Spotify connection required"
    );
  });

  test("should use the default error message when the API does not provide one", async () => {
    fetch.mockResolvedValue({
      ok: false,
      json: async () => ({}),
    });

    await expect(getSpotifyAccessToken()).rejects.toThrow(
      "Spotify authorization required"
    );
  });
});