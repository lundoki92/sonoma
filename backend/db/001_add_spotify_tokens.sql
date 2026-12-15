
-- Migration 001 : Ajout des tokens Spotify

CREATE TABLE IF NOT EXISTS user_spotify_tokens (
    user_id INTEGER PRIMARY KEY
        REFERENCES users(id)
        ON DELETE CASCADE,

    spotify_user_id VARCHAR(255) NOT NULL,

    access_token TEXT NOT NULL,

    refresh_token TEXT NOT NULL,

    expires_at TIMESTAMPTZ NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
