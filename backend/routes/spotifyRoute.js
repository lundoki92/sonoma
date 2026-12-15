
import { Router } from "express";
import {
  connectSpotify,
  spotifyCallback,
} from "../controllers/spotifyController.js";

import { auth } from "../middlewares/auth.js";

const spotifyRoute = Router();


spotifyRoute.get("/connect", auth, connectSpotify);

spotifyRoute.get("/callback", spotifyCallback);

export default spotifyRoute;
