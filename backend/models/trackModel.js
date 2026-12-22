import pool from "../server/db.js";


// Retrieve the status of a playlist, only if it belongs to the given host.
// Returning null means: the playlist does not exist OR is not owned by this host.
export async function getPlaylistStatusForHostModel(playlistId, hostId) {
  const result = await pool.query(
    "SELECT status FROM playlists WHERE id = $1 AND host_id = $2",
    [playlistId, hostId]
  );
  return result.rows[0] ?? null;
}

// Retrieve all tracks associated with a playlist.
// The most recently created tracks appear first.
export async function getTracksByPlaylistModel(playlistId) {
  const result = await pool.query(
    `
      SELECT *
      FROM tracks
      WHERE playlist_id = $1
      ORDER BY created_at DESC
    `,
    [playlistId]
  );

  // Return the array of tracks rather than the full PostgreSQL result.
  return result.rows;
}

// Tracks added by the host (no guest attached)
export async function getHostTracksByPlaylistModel(playlistId) {
  const result = await pool.query(
    `SELECT *
     FROM tracks
     WHERE playlist_id = $1 AND guest_id IS NULL
     ORDER BY created_at DESC`,
    [playlistId],
  );
  return result.rows;
}

// Tracks added by one specific guest
export async function getGuestTracksByPlaylistModel(playlistId, guestId) {
  const result = await pool.query(
    `SELECT *
     FROM tracks
     WHERE playlist_id = $1 AND guest_id = $2
     ORDER BY created_at DESC`,
    [playlistId, guestId],
  );
  return result.rows;
}

// Insert a track into a playlist.
export async function addTrackToPlaylistModel(
  playlistId,
  data,
  trackStatus,
  guestId = null,
) {
  // Extract the validated track data provided by the service.
  const {
    external_track_id,
    spotify_uri,
    title,
    artist,
    image_url,
    duration_ms,
  } = data;

  const result = await pool.query(
    `
      INSERT INTO tracks (
        playlist_id,
        guest_id,
        external_track_id,
        spotify_uri,
        title,
        artist,
        image_url,
        duration_ms,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *;
    `,
    [
      playlistId,
      guestId,
      external_track_id,
      spotify_uri,
      title,
      artist,
      image_url,
      duration_ms,
      trackStatus,
    ]
  );

  // Return the newly inserted track.
  return result.rows[0];
}


/**
 * Submit all proposed tracks from one participant to voting.
 *
 * When guestId is null, only the host's tracks are submitted.
 * Otherwise, only the specified guest's tracks are submitted.
 */
export async function submitProposedTracksToVotingModel(
  playlistId,
  guestId = null,
) {
  const result = await pool.query(
    `
      UPDATE tracks
      SET status = 'voting'
      WHERE playlist_id = $1
        AND status = 'proposed'
        AND (
          ($2::INTEGER IS NULL AND guest_id IS NULL)
          OR guest_id = $2
        )
      RETURNING *;
    `,
    [playlistId, guestId]
  );

  return result.rows;
}

// Delete a track from a playlist (host).
export async function deleteTrackFromPlaylistModel(playlistId, trackId) {
  const result = await pool.query(
    `DELETE FROM tracks
     WHERE id = $1 AND playlist_id = $2
     AND status = 'proposed'
     RETURNING *`,
    [trackId, playlistId]
  );

  return result.rows[0] ?? null;
}

// Delete a track added by a specific guest.
export async function deleteGuestTrackFromPlaylistModel(
  playlistId,
  trackId,
  guestId
) {
  const result = await pool.query(
    `DELETE FROM tracks
     WHERE id = $1
       AND playlist_id = $2
       AND guest_id = $3
       AND status = 'proposed'
     RETURNING *`,
    [trackId, playlistId, guestId]
  );

  return result.rows[0] ?? null;
}
