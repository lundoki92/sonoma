
import { jest } from "@jest/globals";

// Mocks des modèles
const getPlaylistByInviteCodeModel = jest.fn();
const createGuestModel = jest.fn();
const getGuestTracksByPlaylistModel = jest.fn();
const addTrackToPlaylistModel = jest.fn();
const submitProposedTracksToVotingModel = jest.fn();
const deleteGuestTrackFromPlaylistModel = jest.fn();

jest.unstable_mockModule("../models/playlistModel.js", () => ({
  getPlaylistByInviteCodeModel,
}));

jest.unstable_mockModule("../models/inviteModel.js", () => ({
  createGuestModel,
}));

jest.unstable_mockModule("../models/trackModel.js", () => ({
  getGuestTracksByPlaylistModel,
  addTrackToPlaylistModel,
  submitProposedTracksToVotingModel,
  deleteGuestTrackFromPlaylistModel,
}));

// Import du service après les mocks
const {
  getInvitePlaylistService,
  getInviteTracksService,
  addInviteTrackService,
  joinPlaylistService,
  submitInviteTracksToVotingService,
  deleteInviteTrackService,
} = await import("../services/inviteService.js");

beforeEach(() => {
  jest.clearAllMocks();
});

// GET INVITE PLAYLIST
describe("getInvitePlaylistService", () => {
  test("should return the playlist associated with an invite code", async () => {
    const playlist = { id: 1, name: "Soirée test" };

    getPlaylistByInviteCodeModel.mockResolvedValue(playlist);

    const result = await getInvitePlaylistService("invite123");

    expect(getPlaylistByInviteCodeModel).toHaveBeenCalledWith("invite123");
    expect(result).toEqual(playlist);
  });

  test("should throw a 404 error when the playlist is not found", async () => {
    getPlaylistByInviteCodeModel.mockResolvedValue(null);

    await expect(
      getInvitePlaylistService("invalidCode")
    ).rejects.toMatchObject({
      message: "Playlist not found",
      statusCode: 404,
    });
  });
});

// GET INVITE TRACKS
describe("getInviteTracksService", () => {
  test("should return only the tracks associated with the guest", async () => {
    const playlist = { id: 1, status: "preparing" };
    const guestId = 5;
    const tracks = [
      { id: 1, title: "Song 1" },
      { id: 2, title: "Song 2" },
    ];

    getPlaylistByInviteCodeModel.mockResolvedValue(playlist);
    getGuestTracksByPlaylistModel.mockResolvedValue(tracks);

    const result = await getInviteTracksService("invite123", guestId);

    expect(getPlaylistByInviteCodeModel).toHaveBeenCalledWith("invite123");
    expect(getGuestTracksByPlaylistModel).toHaveBeenCalledWith(1, guestId);
    expect(result).toEqual(tracks);
  });

  test("should throw a 404 error when the invite code is invalid", async () => {
    getPlaylistByInviteCodeModel.mockResolvedValue(null);

    await expect(
      getInviteTracksService("invalidCode", 5)
    ).rejects.toMatchObject({
      message: "Playlist not found",
      statusCode: 404,
    });

    expect(getGuestTracksByPlaylistModel).not.toHaveBeenCalled();
  });
});

// ADD INVITE TRACK
describe("addInviteTrackService", () => {
  const trackData = {
    external_track_id: "spotify123",
    spotify_uri: "spotify:track:123",
    title: "Test song",
    artist: "Test artist",
    image_url: "https://example.com/image.jpg",
    duration_ms: 180000,
  };

  test("should add a track with proposed status when the playlist is preparing", async () => {
    const playlist = { id: 1, status: "preparing" };
    const newTrack = { id: 10, ...trackData, status: "proposed" };

    getPlaylistByInviteCodeModel.mockResolvedValue(playlist);
    addTrackToPlaylistModel.mockResolvedValue(newTrack);

    const result = await addInviteTrackService(
      "invite123",
      5,
      trackData
    );

    expect(addTrackToPlaylistModel).toHaveBeenCalledWith(
      1,
      trackData,
      "proposed",
      5
    );

    expect(result).toEqual(newTrack);
  });

  test("should add a track with proposed status when the playlist is not preparing", async () => {
    const playlist = { id: 1, status: "voting" };
    const newTrack = { id: 10, ...trackData, status: "proposed" };

    getPlaylistByInviteCodeModel.mockResolvedValue(playlist);
    addTrackToPlaylistModel.mockResolvedValue(newTrack);

    const result = await addInviteTrackService(
      "invite123",
      5,
      trackData
    );

    expect(addTrackToPlaylistModel).toHaveBeenCalledWith(
      1,
      trackData,
      "proposed",
      5
    );

    expect(result).toEqual(newTrack);
  });

  test("should throw a 400 error when the playlist is finished", async () => {
    getPlaylistByInviteCodeModel.mockResolvedValue({
      id: 1,
      status: "finished",
    });

    await expect(
      addInviteTrackService("invite123", 5, trackData)
    ).rejects.toMatchObject({
      message: "This playlist is finished",
      statusCode: 400,
    });

    expect(addTrackToPlaylistModel).not.toHaveBeenCalled();
  });
});

// SUBMIT PROPOSED TRACKS TO VOTING
describe("submitInviteTracksToVotingService", () => {
  test("should submit all proposed tracks belonging to the guest", async () => {
    const guestId = 5;
    const tracks = [
      { id: 1, title: "Song 1", status: "voting" },
      { id: 2, title: "Song 2", status: "voting" },
    ];

    getPlaylistByInviteCodeModel.mockResolvedValue({
      id: 1,
      status: "voting",
    });

    submitProposedTracksToVotingModel.mockResolvedValue(tracks);

    const result = await submitInviteTracksToVotingService(
      "invite123",
      guestId
    );

    expect(getPlaylistByInviteCodeModel).toHaveBeenCalledWith("invite123");

    expect(submitProposedTracksToVotingModel).toHaveBeenCalledWith(
      1,
      guestId
    );

    expect(result).toEqual(tracks);
  });

  test("should throw a 404 error when the invite code is invalid", async () => {
    getPlaylistByInviteCodeModel.mockResolvedValue(null);

    await expect(
      submitInviteTracksToVotingService("invalidCode", 5)
    ).rejects.toMatchObject({
      message: "Playlist not found",
      statusCode: 404,
    });

    expect(submitProposedTracksToVotingModel).not.toHaveBeenCalled();
  });
});

// JOIN PLAYLIST
describe("joinPlaylistService", () => {
  test("should register a guest and return a guest token", async () => {
    const playlist = { id: 1, status: "preparing" };
    const guest = {
      id: 5,
      playlist_id: 1,
      guest_name: "Alice",
    };

    getPlaylistByInviteCodeModel.mockResolvedValue(playlist);
    createGuestModel.mockResolvedValue(guest);

    const result = await joinPlaylistService(
      "invite123",
      "Alice"
    );

    expect(createGuestModel).toHaveBeenCalledTimes(1);

    const [playlistId, guestName, guestToken] =
      createGuestModel.mock.calls[0];

    expect(playlistId).toBe(1);
    expect(guestName).toBe("Alice");
    expect(guestToken).toEqual(expect.any(String));

    expect(result.guest).toEqual(guest);
    expect(result.guestToken).toBe(guestToken);
  });

  test("should trim the guest name before registration", async () => {
    getPlaylistByInviteCodeModel.mockResolvedValue({
      id: 1,
      status: "preparing",
    });

    createGuestModel.mockResolvedValue({ id: 5 });

    await joinPlaylistService("invite123", "  Alice  ");

    expect(createGuestModel.mock.calls[0][1]).toBe("Alice");
  });

  test("should throw a 400 error when the playlist is finished", async () => {
    getPlaylistByInviteCodeModel.mockResolvedValue({
      id: 1,
      status: "finished",
    });

    await expect(
      joinPlaylistService("invite123", "Alice")
    ).rejects.toMatchObject({
      message: "This playlist is finished",
      statusCode: 400,
    });

    expect(createGuestModel).not.toHaveBeenCalled();
  });

  // DELETE INVITE TRACK
describe("deleteInviteTrackService", () => {
  test("should delete a track belonging to the guest", async () => {
    const guestId = 5;
    const deletedTrack = {
      id: 10,
      title: "Song 1",
      status: "proposed",
      guest_id: guestId,
    };

    getPlaylistByInviteCodeModel.mockResolvedValue({
      id: 1,
      status: "preparing",
    });

    deleteGuestTrackFromPlaylistModel.mockResolvedValue(deletedTrack);

    const result = await deleteInviteTrackService(
      "invite123",
      10,
      guestId
    );

    expect(getPlaylistByInviteCodeModel).toHaveBeenCalledWith("invite123");

    expect(deleteGuestTrackFromPlaylistModel).toHaveBeenCalledWith(
      1,
      10,
      guestId
    );

    expect(result).toEqual(deletedTrack);
  });

  test("should throw a 404 error when the playlist does not exist", async () => {
    getPlaylistByInviteCodeModel.mockResolvedValue(null);

    await expect(
      deleteInviteTrackService("invalidCode", 10, 5)
    ).rejects.toMatchObject({
      message: "Playlist not found",
      statusCode: 404,
    });

    expect(deleteGuestTrackFromPlaylistModel).not.toHaveBeenCalled();
  });

  test("should throw a 404 error when the track does not belong to the guest or is already submitted", async () => {
    getPlaylistByInviteCodeModel.mockResolvedValue({
      id: 1,
      status: "preparing",
    });

    deleteGuestTrackFromPlaylistModel.mockResolvedValue(null);

    await expect(
      deleteInviteTrackService("invite123", 10, 5)
    ).rejects.toMatchObject({
      message: "Track not found in your playlist",
      statusCode: 404,
    });

    expect(deleteGuestTrackFromPlaylistModel).toHaveBeenCalledWith(
      1,
      10,
      5
    );
  });
});
});
