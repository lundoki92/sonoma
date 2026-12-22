import express from "express";
import {
  createPlaylistController,
  getPlaylistByIdController,
  getMyPlaylistsController,
  deletePlaylistController,
} from "../controllers/playlistController.js";
import { auth } from '../middlewares/auth.js'

const routePlaylist = express.Router();


// HOST 
// Create a new playlist.
routePlaylist.post("/", auth, createPlaylistController);
// Retrieve all playlist 
routePlaylist.get("/", auth, getMyPlaylistsController);
// Retrieve a playlist by its ID.
routePlaylist.get("/:id", auth, getPlaylistByIdController);
// Delete a playlist and all its associated data.
routePlaylist.delete("/:id", auth, deletePlaylistController);



export default routePlaylist;
