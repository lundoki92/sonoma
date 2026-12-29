
export async function getSpotifyAccessToken() {

  const response = await fetch(
    "/api/spotify/access-token",
    {
      method: "GET",
      credentials: "include",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Spotify authorization required"
    );
  }

  return data.accessToken;
}

// When the frontend needs to use Spotify:
//
// 1. The frontend calls /api/spotify/access-token.
// 2. The backend identifies the logged-in Sonoma user.
// 3. It retrieves the user's Spotify tokens from PostgreSQL.
// 4. The model automatically decrypts the stored tokens.
// 5. The service checks whether the access token is still valid.
// 6. If the token has expired or is about to expire,
//    the service uses the refresh token to obtain a new access token.
// 7. The backend returns only the access token to React.
//
// The refresh token is never exposed to the frontend.