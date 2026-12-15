
import db from "../server/db.js";

import {
  encryptToken,
  decryptToken,
} from "../services/tokenEncryption.js";

// SAVE SPOTIFY TOKENS
export async function saveSpotifyTokens({
  userId,
  spotifyUserId,
  accessToken,
  refreshToken,
  expiresAt,
}) {

  // Encrypt both tokens BEFORE saving them.
  const encryptedAccessToken =
    encryptToken(accessToken);

  const encryptedRefreshToken =
    encryptToken(refreshToken);

  const { rows } = await db.query(
    `INSERT INTO user_spotify_tokens (
      user_id,
      spotify_user_id,
      access_token,
      refresh_token,
      expires_at
    )
    VALUES ($1, $2, $3, $4, $5)

    ON CONFLICT (user_id)
    DO UPDATE SET
      spotify_user_id = EXCLUDED.spotify_user_id,
      access_token = EXCLUDED.access_token,
      refresh_token = EXCLUDED.refresh_token,
      expires_at = EXCLUDED.expires_at,
      updated_at = CURRENT_TIMESTAMP

    RETURNING user_id`,
    [
      userId,
      spotifyUserId,
      encryptedAccessToken,
      encryptedRefreshToken,
      expiresAt,
    ]
  );

  return rows[0];
}


// GET SPOTIFY TOKENS
export async function getSpotifyTokens(userId) {

  const { rows } = await db.query(
    `SELECT *
     FROM user_spotify_tokens
     WHERE user_id = $1`,
    [userId]
  );

  const saved = rows[0];

  if (!saved) {
    return null;
  }

  // Decrypt the tokens AFTER retrieving them.
  return {
    ...saved,

    access_token: decryptToken(
      saved.access_token
    ),

    refresh_token: decryptToken(
      saved.refresh_token
    ),
  };
}
