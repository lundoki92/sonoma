import express from "express";
import { guestAuth } from "../middlewares/guestAuth.js";
import {
  getInvitePlaylistController,
  getInviteTracksController,
  addInviteTrackController,
  joinPlaylistController,
} from "../controllers/inviteController.js";
import { searchSpotifyTracksController } from "../controllers/musicController.js";

const inviteRoute = express.Router();

// Public: the guest only needs the code to see the name and join
inviteRoute.get("/:code", getInvitePlaylistController);
inviteRoute.post("/:code/join", joinPlaylistController);

// Reserved to guests who have joined
inviteRoute.get("/:code/tracks", guestAuth, getInviteTracksController);
inviteRoute.post("/:code/tracks", guestAuth, addInviteTrackController);

// Search for Spotify tracks as an authenticated guest.
inviteRoute.get(
  "/:code/music/search",
  guestAuth,
  searchSpotifyTracksController,
);

export default inviteRoute;