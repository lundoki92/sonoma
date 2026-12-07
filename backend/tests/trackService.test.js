
import { jest } from "@jest/globals";

// Mocks for trackModel
const getPlaylistStatusForHostModel = jest.fn();
const getTracksByPlaylistModel = jest.fn();
const addTrackToPlaylistModel = jest.fn();
const submitTrackToVotingModel = jest.fn();

jest.unstable_mockModule("../models/trackModel.js", () => ({
  getPlaylistStatusForHostModel,
  getTracksByPlaylistModel,
  addTrackToPlaylistModel,
  submitTrackToVotingModel,
}));

// Import service after mocking the model
const {
  getTracksByPlaylistService,
  addTrackToPlaylistService,
  submitTrackToVotingService,
} = await import("../services/trackService.js");

beforeEach(() => {
  jest.clearAllMocks();
});

// GET TRACKS BY PLAYLIST
describe("getTracksByPlaylistService", () => {
  test("should return tracks when the playlist belongs to the host", async () => {
    const tracks = [
      { id: 1, title: "Song 1" },
      { id: 2, title: "Song 2" },
    ];

    getPlaylistStatusForHostModel.mockResolvedValue({
      status: "active",
    });
    getTracksByPlaylistModel.mockResolvedValue(tracks);

    const result = await getTracksByPlaylistService(1, 2);

    expect(getPlaylistStatusForHostModel).toHaveBeenCalledWith(1, 2);
    expect(getTracksByPlaylistModel).toHaveBeenCalledWith(1);
    expect(result).toEqual(tracks);
  });

  test("should throw a 404 error when the playlist does not belong to the host", async () => {
    getPlaylistStatusForHostModel.mockResolvedValue(null);

    await expect(
      getTracksByPlaylistService(1, 2),
    ).rejects.toMatchObject({
      message: "Playlist not found",
      statusCode: 404,
    });

    expect(getTracksByPlaylistModel).not.toHaveBeenCalled();
  });
});

// ADD TRACK TO PLAYLIST
describe("addTrackToPlaylistService", () => {
  const trackData = {
    external_track_id: "spotify123",
    spotify_uri: "spotify:track:123",
    title: "Test song",
    artist: "Test artist",
    image_url: "https://example.com/image.jpg",
    duration_ms: 180000,
  };

  test("should add a track with proposed status", async () => {
    const newTrack = {
      id: 1,
      ...trackData,
      status: "proposed",
    };

    getPlaylistStatusForHostModel.mockResolvedValue({
      status: "active",
    });
    addTrackToPlaylistModel.mockResolvedValue(newTrack);

    const result = await addTrackToPlaylistService(1, 2, trackData);

    expect(getPlaylistStatusForHostModel).toHaveBeenCalledWith(1, 2);
    expect(addTrackToPlaylistModel).toHaveBeenCalledWith(
      1,
      trackData,
      "proposed",
    );
    expect(result).toEqual(newTrack);
  });

  test("should throw a 404 error when the playlist does not exist", async () => {
    getPlaylistStatusForHostModel.mockResolvedValue(null);

    await expect(
      addTrackToPlaylistService(1, 2, trackData),
    ).rejects.toMatchObject({
      message: "Playlist not found",
      statusCode: 404,
    });

    expect(addTrackToPlaylistModel).not.toHaveBeenCalled();
  });

  test("should throw a 400 error when the playlist is finished", async () => {
    getPlaylistStatusForHostModel.mockResolvedValue({
      status: "finished",
    });

    await expect(
      addTrackToPlaylistService(1, 2, trackData),
    ).rejects.toMatchObject({
      message: "This playlist is finished",
      statusCode: 400,
    });

    expect(addTrackToPlaylistModel).not.toHaveBeenCalled();
  });
});

// SUBMIT TRACK TO VOTING
describe("submitTrackToVotingService", () => {
  test("should submit the host's own proposed track to voting", async () => {
    const track = {
      id: 1,
      status: "voting",
    };

    getPlaylistStatusForHostModel.mockResolvedValue({
      status: "active",
    });
    submitTrackToVotingModel.mockResolvedValue(track);

    const result = await submitTrackToVotingService(1, 10, 1);

    expect(getPlaylistStatusForHostModel).toHaveBeenCalledWith(1, 10);
    expect(submitTrackToVotingModel).toHaveBeenCalledWith(1, 1);
    expect(result).toEqual(track);
  });

  test("should throw a 404 error when the playlist does not belong to the host", async () => {
    getPlaylistStatusForHostModel.mockResolvedValue(null);

    await expect(
      submitTrackToVotingService(1, 10, 1),
    ).rejects.toMatchObject({
      message: "Playlist not found",
      statusCode: 404,
    });

    expect(submitTrackToVotingModel).not.toHaveBeenCalled();
  });

  test("should throw a 400 error when the playlist is not active", async () => {
    getPlaylistStatusForHostModel.mockResolvedValue({
      status: "preparing",
    });

    await expect(
      submitTrackToVotingService(1, 10, 1),
    ).rejects.toMatchObject({
      message: "Tracks can only be submitted to an active playlist",
      statusCode: 400,
    });

    expect(submitTrackToVotingModel).not.toHaveBeenCalled();
  });

  test("should throw a 404 error when the track cannot be submitted", async () => {
    getPlaylistStatusForHostModel.mockResolvedValue({
      status: "active",
    });
    submitTrackToVotingModel.mockResolvedValue(null);

    await expect(
      submitTrackToVotingService(1, 10, 1),
    ).rejects.toMatchObject({
      message: "Track not found or not eligible for submission",
      statusCode: 404,
    });

    expect(submitTrackToVotingModel).toHaveBeenCalledWith(1, 1);
  });
});
