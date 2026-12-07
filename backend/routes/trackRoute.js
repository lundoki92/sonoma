import express from "express";
import {
  getTracksByPlaylistController,
  addTrackToPlaylistController,
  submitTrackToVotingController,
} from "../controllers/trackController.js";
import { auth } from "../middlewares/auth.js";

const trackRoute = express.Router();


//HOST
// Retrieve all tracks belonging to a playlist.
trackRoute.get("/:playlistId/tracks", auth, getTracksByPlaylistController);

// Add a new track to a playlist.
trackRoute.post("/:playlistId/tracks", auth, addTrackToPlaylistController);

// Submit track to vote.
trackRoute.patch(
  "/:playlistId/tracks/:trackId/submit-to-vote",
  auth,
  submitTrackToVotingController,
);

export default trackRoute;
