import { jest } from "@jest/globals";

const searchSpotifyTracksMock = jest.fn();
const authMock = jest.fn();

jest.unstable_mockModule("../controllers/musicController.js", () => ({
  searchSpotifyTracksController: searchSpotifyTracksMock,
}));

jest.unstable_mockModule("../middlewares/auth.js", () => ({
  auth: authMock,
}));

const { default: musicRoute } = await import("../routes/musicRoute.js");

describe("musicRoute", () => {
  const routes = musicRoute.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: layer.route.methods,
      handlers: layer.route.stack.map((handler) => handler.handle),
    }));

  test("GET /search utilise searchSpotifyTracksController", () => {
    const route = routes.find((r) => r.path === "/search");

    expect(route).toBeDefined();
    expect(route.methods.get).toBe(true);
    expect(route.handlers).toContain(searchSpotifyTracksMock);
  });

  test("la route /search est protégée par le middleware auth", () => {
    const route = routes.find((r) => r.path === "/search");

    expect(route).toBeDefined();
    expect(route.handlers).toContain(authMock);
  });

  test("auth est exécuté avant le contrôleur de recherche Spotify", () => {
    const route = routes.find((r) => r.path === "/search");

    expect(route.handlers).toEqual([
      authMock,
      searchSpotifyTracksMock,
    ]);
  });

  test("musicRoute contient uniquement la route de recherche", () => {
    expect(routes).toHaveLength(1);
  });
});