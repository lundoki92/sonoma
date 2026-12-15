
import crypto from "node:crypto";
import jwt from "jsonwebtoken";

import * as SpotifyToken from "../models/spotifyTokenModel.js";

// Spotify OAuth URLs
const SPOTIFY_AUTHORIZE_URL =
  "https://accounts.spotify.com/authorize";

const SPOTIFY_TOKEN_URL =
  "https://accounts.spotify.com/api/token";

// Backend callback URL
const BACKEND_URL =
  process.env.BACKEND_URL.replace(/\/$/, "");

const REDIRECT_URI =
  `${BACKEND_URL}/api/spotify/callback`;

// Permissions requested from the Spotify user
const SCOPES = [
  "streaming",
  "user-read-email",
  "user-read-private",
  "user-read-playback-state",
  "user-modify-playback-state",
].join(" ");


// =====================================================
// 1. CREATE SPOTIFY AUTHORIZATION URL
// =====================================================

export function createSpotifyAuthorizationUrl(userId) {

  // Generate a random state value to secure the redirection
  const state = crypto.randomBytes(32).toString("hex");

  // Create a temporary signed token containing the Sonoma user ID
  // This token will be stored in a secure cookie for 10 minutes
  const stateToken = jwt.sign(
    {
      userId,
      state,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "10m",
    }
  );

  // Build Spotify authorization parameters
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


// =====================================================
// 2. EXCHANGE SPOTIFY AUTHORIZATION CODE FOR TOKENS
// =====================================================

export async function exchangeSpotifyCode(code) {

  // Encode Spotify application credentials
  const credentials = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString("base64");

  // Send authorization code to Spotify
  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",

    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },

    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT_URI,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      "Spotify authorization code exchange failed"
    );
  }

  return data;
}


// =====================================================
// 3. REFRESH SPOTIFY ACCESS TOKEN
// =====================================================

export async function refreshSpotifyToken(refreshToken) {

  // Encode Spotify application credentials
  const credentials = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString("base64");

  // Ask Spotify for a new access token
  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",

    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },

    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      "Spotify token refresh failed"
    );
  }

  return data;
}


// =====================================================
// 4. GET A VALID SPOTIFY ACCESS TOKEN
// =====================================================

export async function getValidSpotifyAccessToken(userId) {

  // Retrieve the user's saved Spotify tokens
  // The model automatically decrypts them
  const saved = await SpotifyToken.getSpotifyTokens(userId);

  if (!saved) {
    throw new Error("Spotify is not connected");
  }

  // Check whether the access token expires within 60 seconds
  const expiresSoon =
    new Date(saved.expires_at).getTime() < Date.now() + 60000;

  // If the token is still valid, return it
  if (!expiresSoon) {
    return saved.access_token;
  }

  // Otherwise, request a new access token
  const refreshed = await refreshSpotifyToken(
    saved.refresh_token
  );

  // Spotify may or may not return a new refresh token
  const newRefreshToken =
    refreshed.refresh_token ?? saved.refresh_token;

  // Calculate the new expiration date
  const expiresAt = new Date(
    Date.now() + refreshed.expires_in * 1000
  );

  // Save the updated tokens
  // The model automatically encrypts them before storage
  await SpotifyToken.saveSpotifyTokens({
    userId,
    spotifyUserId: saved.spotify_user_id,
    accessToken: refreshed.access_token,
    refreshToken: newRefreshToken,
    expiresAt,
  });

  return refreshed.access_token;
}
