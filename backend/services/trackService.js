import {
  getPlaylistStatusForHostModel,
  getHostTracksByPlaylistModel,
  addTrackToPlaylistModel,
  submitProposedTracksToVotingModel,
  deleteTrackFromPlaylistModel,
} from "../models/trackModel.js";

// Retrieve all tracks from a playlist after checking that it exists.
export async function getTracksByPlaylistService(playlistId, hostId) {
  // Retrieve the playlist status to verify that the playlist exists.
  const playlist = await getPlaylistStatusForHostModel(playlistId, hostId);

  // Stop the operation if the playlist does not exist.
  if (!playlist) {
    const error = new Error("Playlist not found");
    error.statusCode = 404;
    throw error;
  }

  // Fetch the tracks belonging to the playlist.
  return getHostTracksByPlaylistModel(playlistId);
}

// Add a track to a playlist while applying the playlist's business rules.
export async function addTrackToPlaylistService(playlistId, hostId, data) {
  // Retrieve the playlist status before attempting to add the track.
  const playlist = await getPlaylistStatusForHostModel(playlistId, hostId);

  // A track cannot be added to a playlist that does not exist.
  if (!playlist) {
    const error = new Error("Playlist not found");
    error.statusCode = 404;
    throw error;
  }

  // Prevent modifications to a finished playlist.
  if (playlist.status === "finished") {
    const error = new Error("This playlist is finished");
    error.statusCode = 400;
    throw error;
  }

  // Determine the track status according to the playlist status.
  // Tracks added during preparation are selected automatically.
  // Tracks added in other non-finished states are proposed.
  // const trackStatus =
  // playlist.status === "preparing" ? "proposed" : "voting";
  const trackStatus = "proposed";

  // Delegate the database insertion to the model layer.
  return addTrackToPlaylistModel(playlistId, data, trackStatus);
}

// Submit all proposed tracks belonging to the host.
export async function submitProposedTracksToVotingService(playlistId, hostId) {
  const playlist = await getPlaylistStatusForHostModel(playlistId, hostId);

  if (!playlist) {
    const error = new Error("Playlist not found");
    error.statusCode = 404;
    throw error;
  }

  return submitProposedTracksToVotingModel(playlistId, null);
}

// Delete a track from a playlist owned by the host.
export async function deleteTrackFromPlaylistService(
  playlistId,
  trackId,
  hostId
) {
  // Check that the playlist belongs to the host.
  const playlist = await getPlaylistStatusForHostModel(
    playlistId,
    hostId
  );

  if (!playlist) {
    const error = new Error("Playlist not found");
    error.statusCode = 404;
    throw error;
  }

  const deletedTrack = await deleteTrackFromPlaylistModel(
    playlistId,
    trackId
  );

  if (!deletedTrack) {
    const error = new Error("Track not found in this playlist");
    error.statusCode = 404;
    throw error;
  }

  return deletedTrack;
}