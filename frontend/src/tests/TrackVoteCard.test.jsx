
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, test, expect, vi } from "vitest";

import TrackVoteCard from "../components/common/TrackVoteCard";

describe("TrackVoteCard", () => {
  const track = {
    id: 1,
    title: "Get Lucky",
    artist: "Daft Punk",
    image_url: "https://example.com/get-lucky.jpg",
    added_by: "Alice",
    vote_count: 3,
    voted: false,
  };

  test("should display the track information", () => {
    render(
      <TrackVoteCard
        track={track}
        onToggleVote={vi.fn()}
      />
    );

    expect(screen.getByText("Get Lucky")).toBeInTheDocument();
    expect(screen.getByText("Daft Punk")).toBeInTheDocument();
    expect(screen.getByText("par Alice")).toBeInTheDocument();
    expect(screen.getByText("3 votes")).toBeInTheDocument();
  });

  test("should display the track cover", () => {
    render(
      <TrackVoteCard
        track={track}
        onToggleVote={vi.fn()}
      />
    );

    expect(
      screen.getByAltText("Pochette de Get Lucky")
    ).toHaveAttribute("src", track.image_url);
  });

  test("should display a placeholder when the track has no cover", () => {
    render(
      <TrackVoteCard
        track={{ ...track, image_url: null }}
        onToggleVote={vi.fn()}
      />
    );

    expect(screen.getByText("Pochette")).toBeInTheDocument();
  });

  test("should display the correct vote button when the user has not voted", () => {
    render(
      <TrackVoteCard
        track={{ ...track, voted: false }}
        onToggleVote={vi.fn()}
      />
    );

    const button = screen.getByRole("button", {
      name: "Voter pour Get Lucky",
    });

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).not.toHaveClass("voted");
  });

  test("should display the correct vote button when the user has voted", () => {
    render(
      <TrackVoteCard
        track={{ ...track, voted: true }}
        onToggleVote={vi.fn()}
      />
    );

    const button = screen.getByRole("button", {
      name: "Retirer mon vote pour Get Lucky",
    });

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveClass("voted");
  });

  test("should call onToggleVote when clicking the vote button", () => {
    const onToggleVote = vi.fn();

    render(
      <TrackVoteCard
        track={track}
        onToggleVote={onToggleVote}
      />
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Voter pour Get Lucky",
      })
    );

    expect(onToggleVote).toHaveBeenCalledTimes(1);
  });

  test("should disable the vote button while a request is pending", () => {
    render(
      <TrackVoteCard
        track={track}
        onToggleVote={vi.fn()}
        isPending={true}
      />
    );

    expect(
      screen.getByRole("button", {
        name: "Voter pour Get Lucky",
      })
    ).toBeDisabled();
  });

  test("should display zero votes when vote_count is missing", () => {
    render(
      <TrackVoteCard
        track={{ ...track, vote_count: undefined }}
        onToggleVote={vi.fn()}
      />
    );

    expect(screen.getByText("0 votes")).toBeInTheDocument();
  });

  test("should display singular vote when there is only one vote", () => {
    render(
      <TrackVoteCard
        track={{ ...track, vote_count: 1 }}
        onToggleVote={vi.fn()}
      />
    );

    expect(screen.getByText("1 vote")).toBeInTheDocument();
  });

  test("should display an unknown author when added_by is missing", () => {
    render(
      <TrackVoteCard
        track={{ ...track, added_by: null }}
        onToggleVote={vi.fn()}
      />
    );

    expect(screen.getByText("par Inconnu")).toBeInTheDocument();
  });
});
