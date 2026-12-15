import { Router } from "express";
import { searchSpotifyTracksController } from "../controllers/musicController.js";
import { auth } from "../middlewares/auth.js";

const musicRoute = Router();

// Search for tracks in the Spotify catalog.
musicRoute.get("/search", auth, searchSpotifyTracksController);

export default musicRoute;