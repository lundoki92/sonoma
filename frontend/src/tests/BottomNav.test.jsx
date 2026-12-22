import { render, screen } from "@testing-library/react";
import { describe, test, expect, beforeEach, vi } from "vitest";
import { MemoryRouter } from "react-router";

import BottomNav from "../components/common/BottomNav";

describe("BottomNav", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("should display the three navigation links", () => {
    render(
      <MemoryRouter initialEntries={["/playlist/123"]}>
        <BottomNav playlistId="123" />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Proposer" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voter" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "En écoute" })).toBeInTheDocument();
  });

  test("should generate the correct navigation URLs", () => {
    render(
      <MemoryRouter initialEntries={["/playlist/123"]}>
        <BottomNav playlistId="123" />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Proposer" }))
      .toHaveAttribute("href", "/playlist/123");

    expect(screen.getByRole("link", { name: "Voter" }))
      .toHaveAttribute("href", "/playlist/123/vote");

    expect(screen.getByRole("link", { name: "En écoute" }))
      .toHaveAttribute("href", "/playlist/123/listen");
  });

  test("should mark Proposer as active on the playlist route", () => {
    render(
      <MemoryRouter initialEntries={["/playlist/123"]}>
        <BottomNav playlistId="123" />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Proposer" }))
      .toHaveClass("active");

    expect(screen.getByRole("link", { name: "Voter" }))
      .not.toHaveClass("active");

    expect(screen.getByRole("link", { name: "En écoute" }))
      .not.toHaveClass("active");
  });

  test("should mark Voter as active on the vote route", () => {
    render(
      <MemoryRouter initialEntries={["/playlist/123/vote"]}>
        <BottomNav playlistId="123" />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Voter" }))
      .toHaveClass("active");

    expect(screen.getByRole("link", { name: "Proposer" }))
      .not.toHaveClass("active");

    expect(screen.getByRole("link", { name: "En écoute" }))
      .not.toHaveClass("active");
  });

  test("should mark En écoute as active on the listen route", () => {
    render(
      <MemoryRouter initialEntries={["/playlist/123/listen"]}>
        <BottomNav playlistId="123" />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "En écoute" }))
      .toHaveClass("active");

    expect(screen.getByRole("link", { name: "Proposer" }))
      .not.toHaveClass("active");

    expect(screen.getByRole("link", { name: "Voter" }))
      .not.toHaveClass("active");
  });

  test("should use the provided playlist ID in every link", () => {
    render(
      <MemoryRouter initialEntries={["/playlist/abc123"]}>
        <BottomNav playlistId="abc123" />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Proposer" }))
      .toHaveAttribute("href", "/playlist/abc123");

    expect(screen.getByRole("link", { name: "Voter" }))
      .toHaveAttribute("href", "/playlist/abc123/vote");

    expect(screen.getByRole("link", { name: "En écoute" }))
      .toHaveAttribute("href", "/playlist/abc123/listen");
  });
});
