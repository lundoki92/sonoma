import {
  getTracksByPlaylistService,
  addTrackToPlaylistService,
  submitProposedTracksToVotingService,
  deleteTrackFromPlaylistService,
} from "../services/trackService.js";

// Handle the retrieval of tracks belonging to a playlist.
export async function getTracksByPlaylistController(req, res) {
  try {
    const { playlistId } = req.params;

    if (!/^\d+$/.test(playlistId)) {
      return res.status(400).json({
        error: "Invalid playlist ID",
      });
    }

    const tracks = await getTracksByPlaylistService(playlistId, req.user.id);

    return res.status(200).json(tracks);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: error.message,
      });
    }

    console.error("Error fetching tracks:", error);

    return res.status(500).json({
      error: "Failed to fetch tracks",
    });
  }
}

// Handle the addition of a track to a playlist.
export async function addTrackToPlaylistController(req, res) {
  try {
    const { playlistId } = req.params;

    if (!/^\d+$/.test(playlistId)) {
      return res.status(400).json({
        error: "Invalid playlist ID",
      });
    }

    const {
      external_track_id,
      spotify_uri,
      title,
      artist,
      image_url,
      duration_ms,
    } = req.body;

    const duration = Number(duration_ms);

    if (
      typeof external_track_id !== "string" ||
      !external_track_id.trim() ||
      typeof title !== "string" ||
      !title.trim() ||
      typeof artist !== "string" ||
      !artist.trim() ||
      duration_ms === null ||
      duration_ms === undefined ||
      (typeof duration_ms === "string" && !duration_ms.trim()) ||
      !Number.isSafeInteger(duration) ||
      duration <= 0 ||
      (
        image_url !== undefined &&
        image_url !== null &&
        typeof image_url !== "string"
      )
    ) {
      return res.status(400).json({
        error: "Invalid track data",
      });
    }

    const track = await addTrackToPlaylistService(playlistId, req.user.id, {
      external_track_id: external_track_id.trim(),
      spotify_uri: spotify_uri || null,
      title: title.trim(),
      artist: artist.trim(),
      image_url: image_url || null,
      duration_ms: duration,
    });

    return res.status(201).json(track);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "Ce morceau a déjà été proposé",
      });
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: error.message,
      });
    }

    console.error("Error adding track:", error);

    return res.status(500).json({
      error: "Failed to add track",
    });
  }
}

// Submit all proposed tracks belonging to the host.
export async function submitTracksToVotingController(req, res) {
  try {
    const { playlistId } = req.params;

    if (!/^\d+$/.test(playlistId)) {
      return res.status(400).json({
        error: "Invalid playlist ID",
      });
    }

    const tracks = await submitProposedTracksToVotingService(
      playlistId,
      req.user.id
    );

    return res.status(200).json(tracks);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: error.message,
      });
    }

    console.error("Error submitting tracks to voting:", error);

    return res.status(500).json({
      error: "Failed to submit tracks to voting",
    });
  }
}

// Handle the deletion of a track from a playlist.
export async function deleteTrackFromPlaylistController(req, res) {
  try {
    const { playlistId, trackId } = req.params;

    if (!/^\d+$/.test(playlistId) || !/^\d+$/.test(trackId)) {
      return res.status(400).json({
        error: "Invalid playlist or track ID",
      });
    }

    const deletedTrack = await deleteTrackFromPlaylistService(
      playlistId,
      trackId,
      req.user.id
    );

    return res.status(200).json({
      message: "Track deleted successfully",
      track: deletedTrack,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: error.message,
      });
    }

    console.error("Error deleting track:", error);

    return res.status(500).json({
      error: "Failed to delete track",
    });
  }
}
