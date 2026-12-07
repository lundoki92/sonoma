import express from "express";
import { guestAuth } from "../middlewares/guestAuth.js";
import { getInvitePlaylistController, getInviteTracksController, addInviteTrackController, joinPlaylistController, submitInviteTrackToVotingController} from "../controllers/inviteController.js";

const inviteRoute = express.Router();

// Public: the guest only needs the code to see the name and join
inviteRoute.get("/:code", getInvitePlaylistController);
inviteRoute.post("/:code/join", joinPlaylistController);

// Reserved to guests who have joined
inviteRoute.get("/:code/tracks", guestAuth, getInviteTracksController);
inviteRoute.post("/:code/tracks", guestAuth, addInviteTrackController);

inviteRoute.patch(
  "/:code/tracks/:trackId/submit-to-vote",
  guestAuth,
  submitInviteTrackToVotingController,
);

export default inviteRoute;