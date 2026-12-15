
import db from "../server/db.js";

export async function saveSpotifyTokens({
  userId,
  spotifyUserId,
  accessToken,
  refreshToken,
  expiresAt,
}) {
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
      accessToken,
      refreshToken,
      expiresAt,
    ]
  );

  return rows[0];
}

export async function getSpotifyTokens(userId) {
  const { rows } = await db.query(
    `SELECT *
     FROM user_spotify_tokens
     WHERE user_id = $1`,
    [userId]
  );

  return rows[0] ?? null;
}
