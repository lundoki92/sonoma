
import jwt from "jsonwebtoken";
import {
  createSpotifyAuthorizationUrl,
  exchangeSpotifyCode,
  getValidSpotifyAccessToken,
} from "../services/spotifyAuthService.js";

import * as SpotifyToken from "../models/spotifyTokenModel.js";

const REDIRECT_URI =
  `${process.env.BACKEND_URL}/api/spotify/callback`;

export function connectSpotify(req, res) {
  const { url, stateToken } =
    createSpotifyAuthorizationUrl(req.user.id);

  res.cookie("spotify_oauth_state", stateToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
  });

  res.redirect(url);
}


export async function spotifyCallback(req, res) {
  try {
    const { code, state, error } = req.query;

    const stateToken = req.cookies.spotify_oauth_state;

    res.clearCookie("spotify_oauth_state", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    if (error || !code || !state || !stateToken) {
      return res.redirect(
        `${process.env.FRONTEND_URL}/createplaylist?spotify=error`
      );
    }

    const decoded = jwt.verify(
      stateToken,
      process.env.JWT_SECRET
    );

    if (decoded.state !== state) {
      return res.status(403).send("État OAuth invalide");
    }

    const tokens = await exchangeSpotifyCode(code);


    const profileResponse = await fetch(
      "https://api.spotify.com/v1/me",
      {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
        },
      }
    );

    if (!profileResponse.ok) {
      throw new Error("Impossible de récupérer le profil Spotify");
    }

    const profile = await profileResponse.json();


    const expiresAt = new Date(
      Date.now() + tokens.expires_in * 1000
    );

    await SpotifyToken.saveSpotifyTokens({
      userId: decoded.userId,
      spotifyUserId: profile.id,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt,
    });

    // redirect to create playlist
    return res.redirect(
      `${process.env.FRONTEND_URL}/createplaylist?spotify=connected`
    );

  } catch (error) {
    console.error("Erreur OAuth Spotify :", error.message);

    return res.redirect(
      `${process.env.FRONTEND_URL}/createplaylist?spotify=error`
    );
  }
}


export async function getSpotifyAccessToken(req, res) {
  try {
    const accessToken = await getValidSpotifyAccessToken(
      req.user.id
    );

    return res.json({ accessToken });
  } catch (error) {
    console.error("Erreur token Spotify :", error.message);

    return res.status(401).json({
      error: "Connexion Spotify nécessaire",
    });
  }
}