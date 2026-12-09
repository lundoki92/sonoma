import { jest } from "@jest/globals";

// Mocks des contrôleurs
const getVotingTracksMock = jest.fn();
const toggleHostVoteMock = jest.fn();

// Mock du middleware
const authMock = jest.fn();

jest.unstable_mockModule("../controllers/voteController.js", () => ({
  getVotingTracks: getVotingTracksMock,
  toggleHostVote: toggleHostVoteMock,
}));

jest.unstable_mockModule("../middlewares/auth.js", () => ({
  auth: authMock,
}));

const { default: voteRoute } = await import("../routes/voteRoute.js");

describe("voteRoute", () => {
  // Récupération des routes déclarées dans Express
  const routes = voteRoute.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: layer.route.methods,
      handlers: layer.route.stack.map((handler) => handler.handle),
    }));

  test("GET /:playlistId/voting-tracks utilise auth avant getVotingTracks", () => {
    const route = routes.find(
      (r) =>
        r.path === "/:playlistId/voting-tracks" &&
        r.methods.get,
    );

    expect(route).toBeDefined();
    expect(route.handlers).toEqual([
      authMock,
      getVotingTracksMock,
    ]);
  });

  test("POST /:playlistId/tracks/:trackId/vote utilise auth avant toggleHostVote", () => {
    const route = routes.find(
      (r) =>
        r.path === "/:playlistId/tracks/:trackId/vote" &&
        r.methods.post,
    );

    expect(route).toBeDefined();
    expect(route.handlers).toEqual([
      authMock,
      toggleHostVoteMock,
    ]);
  });
});