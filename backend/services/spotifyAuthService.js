
import crypto from "node:crypto";
import jwt from "jsonwebtoken"
import * as SpotifyToken from "../models/spotifyTokenModel.js";

const SPOTIFY_AUTHORIZE_URL =
  "https://accounts.spotify.com/authorize";

const REDIRECT_URI =
  `${process.env.BACKEND_URL}/api/spotify/callback`;

const SCOPES = [
  "streaming",
  "user-read-email",
  "user-read-private",
  "user-read-playback-state",
  "user-modify-playback-state",
].join(" ");

export function createSpotifyAuthorizationUrl(userId) {
  // secure redirection
  const state = crypto.randomBytes(32).toString("hex");

  // keep sonoma user identity
  // for 10min in cookie
  const stateToken = jwt.sign(
    { userId, state },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );

  const params = new URLSearchParams({
    client_id: process.env.SPOTIFY_CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    state,
  });

  return {
    url: `${SPOTIFY_AUTHORIZE_URL}?${params}`,
    stateToken,
  };
}

//crypto.randomBytes(32) generates a random value to identify the authentication attempt.
//jwt.sign() creates a temporary signed token containing the Sonoma user's ID.
//URLSearchParams() properly builds the parameters for the Spotify authorization URL.
//scope defines the permissions requested from the user.



export async function refreshSpotifyToken(refreshToken) {
  const credentials = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString("base64");

  const response = await fetch(
    "https://accounts.spotify.com/api/token",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error("Impossible de renouveler le token Spotify");
  }

  return data;
}


export async function getValidSpotifyAccessToken(userId) {
  const saved = await SpotifyToken.getSpotifyTokens(userId);

  if (!saved) {
    throw new Error("Spotify n'est pas connecté");
  }

  // token expired ?
  const expiresSoon =
    new Date(saved.expires_at).getTime() < Date.now() + 60000;

  if (!expiresSoon) {
    return saved.access_token;
  }

  // new token
  const refreshed = await refreshSpotifyToken(
    saved.refresh_token
  );

  // Spotify doesn't send a new token
  const newRefreshToken =
    refreshed.refresh_token ?? saved.refresh_token;

  const expiresAt = new Date(
    Date.now() + refreshed.expires_in * 1000
  );

  // update data
  await SpotifyToken.saveSpotifyTokens({
    userId,
    spotifyUserId: saved.spotify_user_id,
    accessToken: refreshed.access_token,
    refreshToken: newRefreshToken,
    expiresAt,
  });

  return refreshed.access_token;
}
