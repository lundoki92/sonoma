
import { Router } from "express";
import {
  connectSpotify,
  spotifyCallback,
  getSpotifyAccessToken,
} from "../controllers/spotifyController.js";

import { auth } from "../middlewares/auth.js";

const spotifyRoute = Router();

//Connect a Spotify account
spotifyRoute.get("/connect", auth, connectSpotify);

//Handle the authorization response from Spotify.
spotifyRoute.get("/callback", spotifyCallback);

//- Retrieve a valid access token, automatically refreshing it when necessary (useful for the Spotify player in your frontend)
spotifyRoute.get("/access-token", auth, getSpotifyAccessToken);

export default spotifyRoute;
