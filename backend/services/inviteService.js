import { getPlaylistByInviteCodeModel } from "../models/playlistModel.js";
import { randomUUID } from "node:crypto";
import { createGuestModel } from "../models/inviteModel.js";
import {
  getGuestTracksByPlaylistModel,
  addTrackToPlaylistModel,
  submitTrackToVotingModel,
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

  // The playlist id comes from the server, never from the client
  return addTrackToPlaylistModel(playlist.id, data, trackStatus, guestId);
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
    guestToken,
  );
  return { guest, guestToken };
}

// Submit one of the guest's own proposed tracks to voting.
export async function submitInviteTrackToVotingService(
  code,
  guestId,
  trackId,
) {
  const playlist = await findPlaylistOrThrow(code);

  // if (playlist.status !== "active") {
  //   const error = new Error("Tracks can only be submitted to an active playlist");
  //   error.statusCode = 400;
  //   throw error;
  // }

  const track = await submitTrackToVotingModel(
    playlist.id,
    trackId,
    guestId,
  );

  if (!track) {
    const error = new Error("Track not found or not eligible for submission");
    error.statusCode = 404;
    throw error;
  }

  return track;
}