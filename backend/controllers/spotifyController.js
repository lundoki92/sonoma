
import jwt from "jsonwebtoken";

import {
  createSpotifyAuthorizationUrl,
  exchangeSpotifyCode,
  getValidSpotifyAccessToken,
} from "../services/spotifyAuthService.js";

import * as SpotifyToken from "../models/spotifyTokenModel.js";

// Frontend URL without a trailing slash
const FRONTEND_URL =
  process.env.FRONTEND_URL.replace(/\/$/, "");

const STATE_COOKIE = "spotify_oauth_state";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/spotify",
};


// =====================================================
// 1. CONNECT SPOTIFY
// =====================================================

export function connectSpotify(req, res) {

  // Generate Spotify authorization URL and temporary state token
  const { url, stateToken } =
    createSpotifyAuthorizationUrl(req.user.id);

  // Store temporary state token in an HTTP-only cookie
  res.cookie(STATE_COOKIE, stateToken, {
    ...COOKIE_OPTIONS,
    maxAge: 10 * 60 * 1000,
  });

  // Redirect user to Spotify authorization page
  return res.redirect(url);
}


// =====================================================
// 2. HANDLE SPOTIFY CALLBACK
// =====================================================

export async function spotifyCallback(req, res) {

  try {

    const { code, state, error } = req.query;

    // Retrieve temporary state token from cookie
    const stateToken = req.cookies?.[STATE_COOKIE];

    // Clear temporary cookie
    res.clearCookie(STATE_COOKIE, COOKIE_OPTIONS);

    // Check Spotify response
    if (error || !code || !state || !stateToken) {
      return res.redirect(
        `${FRONTEND_URL}/createplaylist?spotify=error`
      );
    }

    // Verify signed state token
    const decoded = jwt.verify(
      stateToken,
      process.env.JWT_SECRET
    );

    // Compare returned state with original state
    if (decoded.state !== state) {
      return res.status(403).send("Invalid OAuth state");
    }

    // Exchange authorization code for Spotify tokens
    const tokens = await exchangeSpotifyCode(code);

    // Ensure Spotify provided a refresh token
    if (!tokens.refresh_token) {
      throw new Error("Spotify did not provide a refresh token");
    }

    // Retrieve Spotify user profile
    const profileResponse = await fetch(
      "https://api.spotify.com/v1/me",
      {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
        },
      }
    );

    if (!profileResponse.ok) {
      throw new Error("Unable to retrieve Spotify profile");
    }

    const profile = await profileResponse.json();

    // Calculate access token expiration date
    const expiresAt = new Date(
      Date.now() + tokens.expires_in * 1000
    );

    // Save tokens in database
    // The model automatically encrypts them
    await SpotifyToken.saveSpotifyTokens({
      userId: decoded.userId,
      spotifyUserId: profile.id,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt,
    });

    // Redirect user back to playlist creation page
    return res.redirect(
      `${FRONTEND_URL}/createplaylist?spotify=connected`
    );

  } catch (error) {

    console.error(
      "Spotify OAuth error:",
      error.message
    );

    return res.redirect(
      `${FRONTEND_URL}/createplaylist?spotify=error`
    );
  }
}


// =====================================================
// 3. GET A VALID SPOTIFY ACCESS TOKEN
// =====================================================

export async function getSpotifyAccessToken(req, res) {

  try {

    // Retrieve a valid access token
    // Automatically refresh it if necessary
    const accessToken = await getValidSpotifyAccessToken(
      req.user.id
    );

    // Return only the access token to the frontend
    return res.json({ accessToken });

  } catch (error) {

    console.error(
      "Spotify token error:",
      error.message
    );

    return res.status(401).json({
      error: "Spotify connection required",
    });
  }
}
