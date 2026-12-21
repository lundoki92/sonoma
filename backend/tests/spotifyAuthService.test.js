
import { jest } from "@jest/globals";

process.env.BACKEND_URL = "http://127.0.0.1:3000";
process.env.JWT_SECRET = "test-jwt-secret";
process.env.SPOTIFY_CLIENT_ID = "test-client-id";
process.env.SPOTIFY_CLIENT_SECRET = "test-client-secret";

const getSpotifyTokensMock = jest.fn();
const saveSpotifyTokensMock = jest.fn();

jest.unstable_mockModule("../models/spotifyTokenModel.js", () => ({
  getSpotifyTokens: getSpotifyTokensMock,
  saveSpotifyTokens: saveSpotifyTokensMock,
}));

const {
  createSpotifyAuthorizationUrl,
  exchangeSpotifyCode,
  refreshSpotifyToken,
  getValidSpotifyAccessToken,
} = await import("../services/spotifyAuthService.js");

describe("spotifyAuthService", () => {
  beforeEach(() => {
    getSpotifyTokensMock.mockReset();
    saveSpotifyTokensMock.mockReset();
    jest.restoreAllMocks();
  });

  describe("createSpotifyAuthorizationUrl", () => {
    test("should create a Spotify authorization URL", () => {
      const result = createSpotifyAuthorizationUrl(1);
      const url = new URL(result.url);

      expect(url.origin).toBe("https://accounts.spotify.com");
      expect(url.pathname).toBe("/authorize");
      expect(url.searchParams.get("client_id")).toBe("test-client-id");
      expect(url.searchParams.get("response_type")).toBe("code");
      expect(url.searchParams.get("redirect_uri")).toBe(
        "http://127.0.0.1:3000/api/spotify/callback"
      );
      expect(url.searchParams.get("state")).toBeTruthy();
      expect(url.searchParams.get("scope")).toContain("streaming");
      expect(result.stateToken).toBeTruthy();
    });

    test("should generate a different state for each authorization", () => {
      const first = createSpotifyAuthorizationUrl(1);
      const second = createSpotifyAuthorizationUrl(1);

      const firstState = new URL(first.url).searchParams.get("state");
      const secondState = new URL(second.url).searchParams.get("state");

      expect(firstState).not.toBe(secondState);
    });
  });

  describe("exchangeSpotifyCode", () => {
    test("should exchange an authorization code for Spotify tokens", async () => {
      const tokens = {
        access_token: "access-token",
        refresh_token: "refresh-token",
        expires_in: 3600,
      };

      jest.spyOn(globalThis, "fetch").mockResolvedValue({
        ok: true,
        json: async () => tokens,
      });

      const result = await exchangeSpotifyCode("authorization-code");

      expect(fetch).toHaveBeenCalledWith(
        "https://accounts.spotify.com/api/token",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: `Basic ${Buffer.from(
              "test-client-id:test-client-secret"
            ).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          }),
        })
      );

      expect(result).toEqual(tokens);
    });

    test("should throw an error if Spotify rejects the authorization code", async () => {
      jest.spyOn(globalThis, "fetch").mockResolvedValue({
        ok: false,
        json: async () => ({ error: "invalid_grant" }),
      });

      await expect(
        exchangeSpotifyCode("invalid-code")
      ).rejects.toThrow(
        "Spotify authorization code exchange failed"
      );
    });
  });

  describe("refreshSpotifyToken", () => {
    test("should refresh a Spotify access token", async () => {
      const tokens = {
        access_token: "new-access-token",
        expires_in: 3600,
      };

      jest.spyOn(globalThis, "fetch").mockResolvedValue({
        ok: true,
        json: async () => tokens,
      });

      const result = await refreshSpotifyToken("refresh-token");

      expect(fetch).toHaveBeenCalledWith(
        "https://accounts.spotify.com/api/token",
        expect.objectContaining({
          method: "POST",
          body: expect.any(URLSearchParams),
        })
      );

      const requestBody = fetch.mock.calls[0][1].body;

      expect(requestBody.get("grant_type")).toBe("refresh_token");
      expect(requestBody.get("refresh_token")).toBe("refresh-token");
      expect(result).toEqual(tokens);
    });

    test("should throw an error if Spotify rejects the refresh token", async () => {
      jest.spyOn(globalThis, "fetch").mockResolvedValue({
        ok: false,
        json: async () => ({ error: "invalid_grant" }),
      });

      await expect(
        refreshSpotifyToken("invalid-refresh-token")
      ).rejects.toThrow("Spotify token refresh failed");
    });
  });

  describe("getValidSpotifyAccessToken", () => {
    test("should return the saved access token if it is still valid", async () => {
      getSpotifyTokensMock.mockResolvedValue({
        access_token: "valid-access-token",
        refresh_token: "refresh-token",
        expires_at: new Date(Date.now() + 3600000),
      });

      const result = await getValidSpotifyAccessToken(1);

      expect(result).toBe("valid-access-token");
      expect(getSpotifyTokensMock).toHaveBeenCalledWith(1);
      expect(saveSpotifyTokensMock).not.toHaveBeenCalled();
    });

    test("should throw an error if Spotify is not connected", async () => {
      getSpotifyTokensMock.mockResolvedValue(null);

      await expect(
        getValidSpotifyAccessToken(1)
      ).rejects.toThrow("Spotify is not connected");
    });

    test("should refresh and save the token if it expires soon", async () => {
      getSpotifyTokensMock.mockResolvedValue({
        access_token: "old-access-token",
        refresh_token: "old-refresh-token",
        spotify_user_id: "spotify-user-1",
        expires_at: new Date(Date.now() + 30000),
      });

      jest.spyOn(globalThis, "fetch").mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: "new-access-token",
          expires_in: 3600,
        }),
      });

      const result = await getValidSpotifyAccessToken(1);

      expect(result).toBe("new-access-token");
      expect(saveSpotifyTokensMock).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          spotifyUserId: "spotify-user-1",
          accessToken: "new-access-token",
          refreshToken: "old-refresh-token",
          expiresAt: expect.any(Date),
        })
      );
    });

    test("should use the new refresh token if Spotify returns one", async () => {
      getSpotifyTokensMock.mockResolvedValue({
        access_token: "old-access-token",
        refresh_token: "old-refresh-token",
        spotify_user_id: "spotify-user-1",
        expires_at: new Date(Date.now() + 30000),
      });

      jest.spyOn(globalThis, "fetch").mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: "new-access-token",
          refresh_token: "new-refresh-token",
          expires_in: 3600,
        }),
      });

      await getValidSpotifyAccessToken(1);

      expect(saveSpotifyTokensMock).toHaveBeenCalledWith(
        expect.objectContaining({
          refreshToken: "new-refresh-token",
        })
      );
    });
  });
});
