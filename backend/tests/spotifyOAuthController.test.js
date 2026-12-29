
import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";

process.env.FRONTEND_URL = "http://127.0.0.1:5173";
process.env.JWT_SECRET = "test-jwt-secret";
process.env.NODE_ENV = "test";

const createSpotifyAuthorizationUrlMock = jest.fn();
const exchangeSpotifyCodeMock = jest.fn();
const getValidSpotifyAccessTokenMock = jest.fn();
const saveSpotifyTokensMock = jest.fn();

jest.unstable_mockModule("../services/spotifyAuthService.js", () => ({
  createSpotifyAuthorizationUrl: createSpotifyAuthorizationUrlMock,
  exchangeSpotifyCode: exchangeSpotifyCodeMock,
  getValidSpotifyAccessToken: getValidSpotifyAccessTokenMock,
}));

jest.unstable_mockModule("../models/spotifyTokenModel.js", () => ({
  saveSpotifyTokens: saveSpotifyTokensMock,
}));

const {
  connectSpotify,
  spotifyCallback,
  getSpotifyAccessToken,
} = await import("../controllers/spotifyController.js");

describe("spotifyController", () => {
  let req;
  let res;

  beforeEach(() => {
    createSpotifyAuthorizationUrlMock.mockReset();
    exchangeSpotifyCodeMock.mockReset();
    getValidSpotifyAccessTokenMock.mockReset();
    saveSpotifyTokensMock.mockReset();

    globalThis.fetch = jest.fn();

    req = {
      user: { id: 1 },
      query: {},
      cookies: {},
    };

    res = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
      redirect: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      send: jest.fn(),
    };

    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("connectSpotify", () => {
    test("should create the authorization cookie and redirect to Spotify", () => {
      createSpotifyAuthorizationUrlMock.mockReturnValue({
        url: "https://accounts.spotify.com/authorize?test=true",
        stateToken: "signed-state-token",
      });

      connectSpotify(req, res);

      expect(createSpotifyAuthorizationUrlMock).toHaveBeenCalledWith(1);

      expect(res.cookie).toHaveBeenCalledWith(
        "spotify_oauth_state",
        "signed-state-token",
        expect.objectContaining({
          httpOnly: true,
          sameSite: "lax",
          path: "/api/spotify",
          maxAge: 600000,
        })
      );

      expect(res.redirect).toHaveBeenCalledWith(
        "https://accounts.spotify.com/authorize?test=true"
      );
    });
  });

  describe("spotifyCallback", () => {
    test("should redirect to an error page if required parameters are missing", async () => {
      await spotifyCallback(req, res);

      expect(res.clearCookie).toHaveBeenCalledWith(
        "spotify_oauth_state",
        expect.objectContaining({
          path: "/api/spotify",
        })
      );

      expect(res.redirect).toHaveBeenCalledWith(
        "http://127.0.0.1:5173/createplaylist?spotify=error"
      );

      expect(exchangeSpotifyCodeMock).not.toHaveBeenCalled();
    });

    test("should redirect to an error page if Spotify returns an error", async () => {
      req.query = {
        error: "access_denied",
        state: "some-state",
      };

      req.cookies.spotify_oauth_state = "signed-state-token";

      await spotifyCallback(req, res);

      expect(res.redirect).toHaveBeenCalledWith(
        "http://127.0.0.1:5173/createplaylist?spotify=error"
      );

      expect(exchangeSpotifyCodeMock).not.toHaveBeenCalled();
    });

    test("should return 403 if the OAuth state does not match", async () => {
      const stateToken = jwt.sign(
        { userId: 1, state: "original-state" },
        process.env.JWT_SECRET
      );

      req.query = {
        code: "authorization-code",
        state: "different-state",
      };

      req.cookies.spotify_oauth_state = stateToken;

      await spotifyCallback(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.send).toHaveBeenCalledWith("Invalid OAuth state");
      expect(exchangeSpotifyCodeMock).not.toHaveBeenCalled();
    });

    test("should exchange the code, save tokens and redirect after successful authorization", async () => {
      const stateToken = jwt.sign(
        { userId: 1, state: "valid-state" },
        process.env.JWT_SECRET
      );

      req.query = {
        code: "authorization-code",
        state: "valid-state",
      };

      req.cookies.spotify_oauth_state = stateToken;

      exchangeSpotifyCodeMock.mockResolvedValue({
        access_token: "access-token",
        refresh_token: "refresh-token",
        expires_in: 3600,
      });

      globalThis.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          id: "spotify-user-1",
        }),
      });

      await spotifyCallback(req, res);

      expect(exchangeSpotifyCodeMock).toHaveBeenCalledWith(
        "authorization-code"
      );

      expect(globalThis.fetch).toHaveBeenCalledWith(
        "https://api.spotify.com/v1/me",
        {
          headers: {
            Authorization: "Bearer access-token",
          },
        }
      );

      expect(saveSpotifyTokensMock).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          spotifyUserId: "spotify-user-1",
          accessToken: "access-token",
          refreshToken: "refresh-token",
          expiresAt: expect.any(Date),
        })
      );

      expect(res.redirect).toHaveBeenCalledWith(
        "http://127.0.0.1:5173/createplaylist?spotify=connected"
      );
    });

    test("should redirect to an error page if Spotify does not provide a refresh token", async () => {
      const stateToken = jwt.sign(
        { userId: 1, state: "valid-state" },
        process.env.JWT_SECRET
      );

      req.query = {
        code: "authorization-code",
        state: "valid-state",
      };

      req.cookies.spotify_oauth_state = stateToken;

      exchangeSpotifyCodeMock.mockResolvedValue({
        access_token: "access-token",
        expires_in: 3600,
      });

      await spotifyCallback(req, res);

      expect(saveSpotifyTokensMock).not.toHaveBeenCalled();

      expect(res.redirect).toHaveBeenCalledWith(
        "http://127.0.0.1:5173/createplaylist?spotify=error"
      );
    });

    test("should redirect to an error page if the Spotify profile cannot be retrieved", async () => {
      const stateToken = jwt.sign(
        { userId: 1, state: "valid-state" },
        process.env.JWT_SECRET
      );

      req.query = {
        code: "authorization-code",
        state: "valid-state",
      };

      req.cookies.spotify_oauth_state = stateToken;

      exchangeSpotifyCodeMock.mockResolvedValue({
        access_token: "access-token",
        refresh_token: "refresh-token",
        expires_in: 3600,
      });

      globalThis.fetch.mockResolvedValue({
        ok: false,
        json: async () => ({}),
      });

      await spotifyCallback(req, res);

      expect(saveSpotifyTokensMock).not.toHaveBeenCalled();

      expect(res.redirect).toHaveBeenCalledWith(
        "http://127.0.0.1:5173/createplaylist?spotify=error"
      );
    });
  });

  describe("getSpotifyAccessToken", () => {
    test("should return a valid Spotify access token", async () => {
      getValidSpotifyAccessTokenMock.mockResolvedValue("access-token");

      await getSpotifyAccessToken(req, res);

      expect(getValidSpotifyAccessTokenMock).toHaveBeenCalledWith(1);

      expect(res.json).toHaveBeenCalledWith({
        accessToken: "access-token",
      });
    });

    test("should return 401 if the Spotify token cannot be retrieved", async () => {
      getValidSpotifyAccessTokenMock.mockRejectedValue(
        new Error("Spotify is not connected")
      );

      await getSpotifyAccessToken(req, res);

      expect(res.status).toHaveBeenCalledWith(401);

      expect(res.json).toHaveBeenCalledWith({
        error: "Spotify connection required",
      });
    });
  });
});
