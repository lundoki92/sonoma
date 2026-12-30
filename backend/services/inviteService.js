
import { getPlaylistByInviteCodeModel } from "../models/playlistModel.js";
import { randomUUID } from "node:crypto";
import { createGuestModel } from "../models/inviteModel.js";
import {
  getGuestTracksByPlaylistModel,
  addTrackToPlaylistModel,
  submitProposedTracksToVotingModel,
  deleteGuestTrackFromPlaylistModel,
} from "../models/trackModel.js";

// Find the playlist behind an invite code, or throw a 404.
async function findPlaylistOrThrow(code) {
  const playlist = await getPlaylistByInviteCodeModel(code);

  if (!playlist) {
    const error = new Error("Playlist not found");
    error.statusCode = 404;
    throw error;
  }

  return playlist;
}

export async function getInvitePlaylistService(code) {
  return findPlaylistOrThrow(code);
}

export async function getInviteTracksService(code, guestId) {
  const playlist = await findPlaylistOrThrow(code);
  return getGuestTracksByPlaylistModel(playlist.id, guestId);
}

export async function addInviteTrackService(code, guestId, data) {
  const playlist = await findPlaylistOrThrow(code);

  if (playlist.status === "finished") {
    const error = new Error("This playlist is finished");
    error.statusCode = 400;
    throw error;
  }

  // Same rule as for the host
  // const trackStatus = playlist.status === "preparing" ? "proposed" : "voting";
  const trackStatus = "proposed";

  return addTrackToPlaylistModel(
    playlist.id,
    data,
    trackStatus,
    guestId
  );
}

// Submit all proposed tracks belonging to one guest.
export async function submitInviteTracksToVotingService(code, guestId) {
  const playlist = await findPlaylistOrThrow(code);

  return submitProposedTracksToVotingModel(playlist.id, guestId);
}

export async function joinPlaylistService(code, guestName) {
  const playlist = await findPlaylistOrThrow(code);

  if (playlist.status === "finished") {
    const error = new Error("This playlist is finished");
    error.statusCode = 400;
    throw error;
  }

  const guestToken = randomUUID();

  const guest = await createGuestModel(
    playlist.id,
    guestName.trim(),
    guestToken
  );

  return { guest, guestToken };
}


// Guest deletes only a track they added.
export async function deleteInviteTrackService(code, trackId, guestId) {
  const playlist = await findPlaylistOrThrow(code);

  const deletedTrack = await deleteGuestTrackFromPlaylistModel(
    playlist.id,
    trackId,
    guestId
  );

  if (!deletedTrack) {
    const error = new Error("Track not found in your playlist");
    error.statusCode = 404;
    throw error;
  }

  return deletedTrack;
}