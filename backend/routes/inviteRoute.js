import express from "express";
import { guestAuth } from "../middlewares/guestAuth.js";
import * as voteController from "../controllers/voteController.js";
import {
  getInvitePlaylistController,
  getInviteTracksController,
  addInviteTrackController,
  joinPlaylistController,
  submitInviteTracksToVotingController,
  deleteInviteTrackController,
} from "../controllers/inviteController.js";
import { searchSpotifyTracksController } from "../controllers/musicController.js";

const inviteRoute = express.Router();

// Public: the guest only needs the code to see the name and join
inviteRoute.get("/:code", getInvitePlaylistController);
inviteRoute.post("/:code/join", joinPlaylistController);

// Reserved to guests who have joined
inviteRoute.get("/:code/tracks", guestAuth, getInviteTracksController);
inviteRoute.post("/:code/tracks", guestAuth, addInviteTrackController);

// Submit all proposed tracks belonging to the authenticated guest to voting.
inviteRoute.post(
  "/:code/tracks/submit",
  guestAuth,
  submitInviteTracksToVotingController,
);

// Search for Spotify tracks as an authenticated guest.
inviteRoute.get(
  "/:code/music/search",
  guestAuth,
  searchSpotifyTracksController,
);

// Voting routes reserved to authenticated guests.
inviteRoute.get(
  "/:code/voting-tracks",
  guestAuth,
  voteController.getGuestVotingTracks,
);

inviteRoute.post(
  "/:code/tracks/:trackId/vote",
  guestAuth,
  voteController.toggleGuestVote,
);


//delete tracks from playlist 
inviteRoute.delete("/:code/tracks/:trackId", guestAuth,deleteInviteTrackController
);

export default inviteRoute;