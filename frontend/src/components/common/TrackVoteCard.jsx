import "./TrackVoteCard.css";

export default function TrackVoteCard({
  track,
  onToggleVote,
  isPending = false,
}) {
  const voteCount = Number(track.vote_count) || 0;

  return (
    <article className="track-vote-card">
      <div className="track-vote-card__cover">
        {track.image_url ? (
          <img
            src={track.image_url}
            alt={`Pochette de ${track.title}`}
          />
        ) : (
          <span>Pochette</span>
        )}

        <button
          type="button"
          onClick={onToggleVote}
          className={`track-vote-card__heart ${
            track.voted ? "voted" : ""
          }`}
          disabled={isPending}
          aria-label={
            track.voted
              ? `Retirer mon vote pour ${track.title}`
              : `Voter pour ${track.title}`
          }
          aria-pressed={Boolean(track.voted)}
        >
          ♥
        </button>
      </div>

      <div className="track-vote-card__details">
        <h3 className="track-vote-card__title">
          {track.title}
        </h3>

        <p className="track-vote-card__artist">
          {track.artist}
        </p>

        <div className="track-vote-card__meta">
          <span className="track-vote-card__author">
            par {track.added_by || "Inconnu"}
          </span>

          <span className="track-vote-card__votes">
            {voteCount} vote{voteCount !== 1 ? "s" : ""}
          </span>
        </div>
      </div>
    </article>
  );
}
