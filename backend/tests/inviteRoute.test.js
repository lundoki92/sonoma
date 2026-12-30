import { jest } from "@jest/globals";

// Mocks des contrôleurs
const getInvitePlaylistMock = jest.fn();
const getInviteTracksMock = jest.fn();
const addInviteTrackMock = jest.fn();
const joinPlaylistMock = jest.fn();
const searchSpotifyTracksMock = jest.fn();
const submitInviteTracksToVotingMock = jest.fn();
const getGuestVotingTracksMock = jest.fn();
const toggleGuestVoteMock = jest.fn();
const deleteInviteTrackMock = jest.fn();

// Mock du middleware
const guestAuthMock = jest.fn();

jest.unstable_mockModule("../controllers/inviteController.js", () => ({
  getInvitePlaylistController: getInvitePlaylistMock,
  getInviteTracksController: getInviteTracksMock,
  addInviteTrackController: addInviteTrackMock,
  joinPlaylistController: joinPlaylistMock,
  submitInviteTracksToVotingController: submitInviteTracksToVotingMock,
  deleteInviteTrackController: deleteInviteTrackMock,
}));

jest.unstable_mockModule("../controllers/musicController.js", () => ({
  searchSpotifyTracksController: searchSpotifyTracksMock,
}));

jest.unstable_mockModule("../controllers/voteController.js", () => ({
  getGuestVotingTracks: getGuestVotingTracksMock,
  toggleGuestVote: toggleGuestVoteMock,
}));

jest.unstable_mockModule("../middlewares/guestAuth.js", () => ({
  guestAuth: guestAuthMock,
}));

const { default: inviteRoute } = await import("../routes/inviteRoute.js");

describe("inviteRoute", () => {
  // Récupération des routes déclarées dans Express
  const routes = inviteRoute.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: layer.route.methods,
      handlers: layer.route.stack.map((handler) => handler.handle),
    }));

  test("GET /:code utilise le contrôleur getInvitePlaylistController", () => {
    const route = routes.find((r) => r.path === "/:code");

    expect(route).toBeDefined();
    expect(route.methods.get).toBe(true);
    expect(route.handlers).toEqual([getInvitePlaylistMock]);
  });

  test("POST /:code/join utilise le contrôleur joinPlaylistController", () => {
    const route = routes.find((r) => r.path === "/:code/join");

    expect(route).toBeDefined();
    expect(route.methods.post).toBe(true);
    expect(route.handlers).toEqual([joinPlaylistMock]);
  });

  test("GET /:code/tracks utilise guestAuth avant getInviteTracksController", () => {
    const route = routes.find(
      (r) => r.path === "/:code/tracks" && r.methods.get,
    );

    expect(route).toBeDefined();
    expect(route.methods.get).toBe(true);
    expect(route.handlers).toEqual([
      guestAuthMock,
      getInviteTracksMock,
    ]);
  });

  test("POST /:code/tracks utilise guestAuth avant addInviteTrackController", () => {
    const route = routes.find(
      (r) => r.path === "/:code/tracks" && r.methods.post,
    );

    expect(route).toBeDefined();
    expect(route.methods.post).toBe(true);
    expect(route.handlers).toEqual([
      guestAuthMock,
      addInviteTrackMock,
    ]);
  });

  test("GET /:code/music/search utilise guestAuth avant searchSpotifyTracksController", () => {
    const route = routes.find(
      (r) => r.path === "/:code/music/search" && r.methods.get,
    );

    expect(route).toBeDefined();
    expect(route.methods.get).toBe(true);
    expect(route.handlers).toEqual([
      guestAuthMock,
      searchSpotifyTracksMock,
    ]);
  });

  test("POST /:code/tracks/submit utilise guestAuth avant submitInviteTracksToVotingController", () => {
    const route = routes.find(
      (r) => r.path === "/:code/tracks/submit" && r.methods.post,
    );

    expect(route).toBeDefined();
    expect(route.methods.post).toBe(true);
    expect(route.handlers).toEqual([
      guestAuthMock,
      submitInviteTracksToVotingMock,
    ]);
  });

  test("GET /:code/voting-tracks utilise guestAuth avant getGuestVotingTracks", () => {
    const route = routes.find(
      (r) => r.path === "/:code/voting-tracks" && r.methods.get,
    );

    expect(route).toBeDefined();
    expect(route.methods.get).toBe(true);
    expect(route.handlers).toEqual([
      guestAuthMock,
      getGuestVotingTracksMock,
    ]);
  });

  test("POST /:code/tracks/:trackId/vote utilise guestAuth avant toggleGuestVote", () => {
    const route = routes.find(
      (r) =>
        r.path === "/:code/tracks/:trackId/vote" &&
        r.methods.post,
    );

    expect(route).toBeDefined();
    expect(route.methods.post).toBe(true);
    expect(route.handlers).toEqual([
      guestAuthMock,
      toggleGuestVoteMock,
    ]);
  });

  test("guestAuth protège uniquement les routes réservées aux invités", () => {
    const protectedPaths = [
      "/:code/tracks",
      "/:code/music/search",
      "/:code/tracks/submit",
      "/:code/voting-tracks",
      "/:code/tracks/:trackId/vote",
      "/:code/tracks/:trackId",
    ];

    const protectedRoutes = routes.filter(
      (route) => protectedPaths.includes(route.path),
    );

    const publicRoutes = routes.filter(
      (route) => !protectedPaths.includes(route.path),
    );

    expect(protectedRoutes).toHaveLength(6);
    expect(publicRoutes).toHaveLength(2);

    protectedRoutes.forEach((route) => {
      expect(route.handlers[0]).toBe(guestAuthMock);
    });

    publicRoutes.forEach((route) => {
      expect(route.handlers).not.toContain(guestAuthMock);
    });
  });

  test("DELETE /:code/tracks/:trackId utilise guestAuth avant deleteInviteTrackController", () => {
  const route = routes.find(
    (r) =>
      r.path === "/:code/tracks/:trackId" &&
      r.methods.delete
  );

  expect(route).toBeDefined();
  expect(route.methods.delete).toBe(true);
  expect(route.handlers).toEqual([
    guestAuthMock,
    deleteInviteTrackMock,
  ]);
});

});