
import { jest } from "@jest/globals";

const connectSpotifyMock = jest.fn();
const spotifyCallbackMock = jest.fn();
const getSpotifyAccessTokenMock = jest.fn();

const authMock = jest.fn();

jest.unstable_mockModule("../controllers/spotifyController.js", () => ({
  connectSpotify: connectSpotifyMock,
  spotifyCallback: spotifyCallbackMock,
  getSpotifyAccessToken: getSpotifyAccessTokenMock,
}));

jest.unstable_mockModule("../middlewares/auth.js", () => ({
  auth: authMock,
}));

const { default: spotifyRoute } = await import(
  "../routes/spotifyRoute.js"
);

describe("spotifyRoute", () => {
  const routes = spotifyRoute.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: layer.route.methods,
      handlers: layer.route.stack.map((handler) => handler.handle),
    }));

  test("GET /connect should use auth middleware before connectSpotify", () => {
    const route = routes.find((r) => r.path === "/connect");

    expect(route).toBeDefined();
    expect(route.methods.get).toBe(true);
    expect(route.handlers).toEqual([
      authMock,
      connectSpotifyMock,
    ]);
  });

  test("GET /callback should use spotifyCallback without auth middleware", () => {
    const route = routes.find((r) => r.path === "/callback");

    expect(route).toBeDefined();
    expect(route.methods.get).toBe(true);
    expect(route.handlers).toEqual([
      spotifyCallbackMock,
    ]);
  });

  test("GET /access-token should use auth middleware before getSpotifyAccessToken", () => {
    const route = routes.find((r) => r.path === "/access-token");

    expect(route).toBeDefined();
    expect(route.methods.get).toBe(true);
    expect(route.handlers).toEqual([
      authMock,
      getSpotifyAccessTokenMock,
    ]);
  });

  test("only the protected routes should use auth middleware", () => {
    const protectedRoutes = routes.filter(
      (route) =>
        route.path === "/connect" ||
        route.path === "/access-token"
    );

    const publicRoutes = routes.filter(
      (route) => route.path === "/callback"
    );

    protectedRoutes.forEach((route) => {
      expect(route.handlers).toContain(authMock);
    });

    publicRoutes.forEach((route) => {
      expect(route.handlers).not.toContain(authMock);
    });
  });
});
