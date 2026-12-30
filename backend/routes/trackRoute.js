import express from "express";
import {
  getTracksByPlaylistController,
  addTrackToPlaylistController,
  submitTracksToVotingController,
  deleteTrackFromPlaylistController,
} from "../controllers/trackController.js";
import { auth } from "../middlewares/auth.js";

const trackRoute = express.Router();


//HOST
// Retrieve all tracks belonging to a playlist.
trackRoute.get("/:playlistId/tracks", auth, getTracksByPlaylistController);

// Add a new track to a playlist.
trackRoute.post("/:playlistId/tracks", auth, addTrackToPlaylistController);

// Submit all proposed tracks belonging to the host to voting.
trackRoute.post("/:playlistId/tracks/submit", auth, submitTracksToVotingController);


//delete tracks from a playlist host
trackRoute.delete("/:playlistId/tracks/:trackId", auth, deleteTrackFromPlaylistController);

export default trackRoute;
