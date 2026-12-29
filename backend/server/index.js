import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from 'cookie-parser';
import musicRoute from "../routes/musicRoute.js";
import playlistRoute from "../routes/playlistRoute.js";
import trackRoute from "../routes/trackRoute.js";
import voteRoute from "../routes/voteRoute.js";
import db from './db.js';
import { authRouter } from '../routes/authRoute.js';
import { errorsManagement } from '../middlewares/errors.js';
import inviteRoute from "../routes/inviteRoute.js";
import spotifyRoute from "../routes/spotifyRoute.js";
export const app = express();
app.use(helmet());

app.use(express.json());
app.use(cookieParser());

// Parse incoming JSON request bodies.
app.use(express.json());
app.use(cookieParser());        // lit les cookies → req.cookies


// Allow authenticated requests from the frontend.
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  }),
);

// Check the health of the server and its database connection.
app.get("/health", async (req, res) => {
  try {
    // Execute a simple query to verify the database connection.
    await db.query("SELECT 1");

    return res.status(200).json({
      status: "ok",
      database: "connected",
    });
  } catch {
    // Return a service unavailable status if the database is unreachable.
    return res.status(503).json({
      status: "error",
      database: "disconnected",
    });
  }
});

// Register playlist endpoints.
// Example: POST /api/playlists
// Example: GET /api/playlists/12
app.use("/api/playlists", playlistRoute);

// Register track endpoints under the same base URL.
// Example: GET /api/playlists/12/tracks
// Example: POST /api/playlists/12/tracks
app.use("/api/playlists", trackRoute);

// Register music-related endpoints.
// Example: /api/music/...
app.use("/api/music", musicRoute);

app.use("/api/invite", inviteRoute);

// Register vote endpoints under the playlist base URL.
// GET  /api/playlists/12/voting-tracks
// POST /api/playlists/12/tracks/34/vote
// POST /api/playlists/12/tracks/34/guest-vote
app.use("/api/playlists", voteRoute);

// Start the Express server on the configured port.
// app.listen(process.env.PORT);

app.use('/api/auth', authRouter);

app.use("/api/spotify", spotifyRoute);

app.use(errorsManagement);        