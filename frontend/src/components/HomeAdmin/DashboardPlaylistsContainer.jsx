import "./DashboardPlaylistsContainer.css";
import DashboardPlaylistsCard from "./DashboardPlaylistsCard";

export default function DashboardPlaylistsContainer({ playlists = [], onDeletePlaylist, }) {
  return (
    <section className="dashboard-playlists-container">
      <div className="dashboard-playlists-header">
        <h2 className="dashboard-playlists-heading">Soirées récentes</h2>
        <span className="dashboard-playlists-count">
          {playlists.length} {playlists.length > 1 ? "soirées" : "soirée"}
        </span>
      </div>

      <div className="dashboard-playlists-list">
        {playlists.length === 0 ? (
          <p className="dashboard-playlists-empty">
            Tu n'as pas encore de soirée. Crée ta première playlist !
          </p>
        ) : (
          playlists.map((playlist) => (
            <DashboardPlaylistsCard
              key={playlist.id}
              playlist={playlist}
              onDelete={onDeletePlaylist}
            />
          ))
        )}
      </div>
    </section>
  );
}