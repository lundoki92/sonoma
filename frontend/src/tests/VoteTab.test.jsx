
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import {
  describe,
  test,
  expect,
  beforeEach,
  afterEach,
  vi,
} from "vitest";

import VoteTab from "../pages/VoteTab";

const mocks = vi.hoisted(() => ({
  useParams: vi.fn(),
  useAuth: vi.fn(),
}));

vi.mock("react-router", () => ({
  useParams: mocks.useParams,
}));

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("../components/common/Header", () => ({
  default: ({ sessionTitle, userPseudo, variant, backTo }) => (
    <header data-testid="header">
      <span>{sessionTitle}</span>
      <span>{userPseudo}</span>
      <span>{variant}</span>
      <span>{backTo}</span>
    </header>
  ),
}));

vi.mock("../components/common/BottomNav", () => ({
  default: ({ playlistId, inviteCode }) => (
    <nav
      data-testid="bottom-nav"
      data-playlist-id={playlistId}
      data-invite-code={inviteCode}
    />
  ),
}));

describe("VoteTab", () => {
  const playlist = {
    id: "playlist123",
    name: "Soirée test",
    status: "active",
  };

  const tracks = [
    {
      id: 1,
      title: "Get Lucky",
      artist: "Daft Punk",
      image_url: "https://example.com/get-lucky.jpg",
      added_by: "Alice",
      vote_count: 1,
      voted: true,
    },
    {
      id: 2,
      title: "One More Time",
      artist: "Daft Punk",
      image_url: null,
      added_by: "Bob",
      vote_count: 2,
      voted: false,
    },
  ];

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());

    localStorage.clear();
    localStorage.setItem("guest_name", "Alice");

    mocks.useParams.mockReturnValue({
      id: "playlist123",
      code: undefined,
    });

    mocks.useAuth.mockReturnValue({
      user: {
        id: 1,
        username: "Host",
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mockSuccessfulLoad(
    playlistData = playlist,
    tracksData = tracks
  ) {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => playlistData,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => tracksData,
      });
  }

  async function renderLoadedPage(
    playlistData = playlist,
    tracksData = tracks
  ) {
    mockSuccessfulLoad(playlistData, tracksData);

    render(<VoteTab />);

    await screen.findByText("Le grand vote");
  }

  test("should display the loading message while fetching data", () => {
    fetch.mockReturnValue(new Promise(() => {}));

    render(<VoteTab />);

    expect(
      screen.getByText("Chargement des morceaux à voter...")
    ).toBeInTheDocument();
  });

  test("should fetch the host playlist and voting tracks", async () => {
    mockSuccessfulLoad();

    render(<VoteTab />);

    await screen.findByText("Le grand vote");

    expect(fetch).toHaveBeenCalledTimes(2);

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "/api/playlists/playlist123"
    );

    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "/api/playlists/playlist123/voting-tracks"
    );
  });

  test("should fetch the guest playlist and voting tracks", async () => {
    mocks.useParams.mockReturnValue({
      id: undefined,
      code: "invite123",
    });

    mockSuccessfulLoad();

    render(<VoteTab />);

    await screen.findByText("Le grand vote");

    expect(fetch).toHaveBeenCalledTimes(2);

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "/api/invite/invite123"
    );

    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "/api/invite/invite123/voting-tracks"
    );
  });

  test("should display the playlist information for the host", async () => {
    await renderLoadedPage();

    expect(screen.getByTestId("header")).toHaveTextContent(
      "Soirée test"
    );

    expect(screen.getByTestId("header")).toHaveTextContent(
      "Host"
    );

    expect(screen.getByTestId("header")).toHaveTextContent(
      "default"
    );

    expect(screen.getByTestId("header")).toHaveTextContent(
      "/login"
    );

    expect(screen.getByTestId("bottom-nav")).toHaveAttribute(
      "data-playlist-id",
      "playlist123"
    );
  });

  test("should display the playlist information for a guest", async () => {
    mocks.useParams.mockReturnValue({
      id: undefined,
      code: "invite123",
    });

    await renderLoadedPage();

    expect(screen.getByTestId("header")).toHaveTextContent(
      "Soirée test"
    );

    expect(screen.getByTestId("header")).toHaveTextContent(
      "Alice"
    );

    expect(screen.getByTestId("header")).toHaveTextContent(
      "guest"
    );

    expect(screen.getByTestId("header")).toHaveTextContent(
      "/join/invite123"
    );

    expect(screen.getByTestId("bottom-nav")).toHaveAttribute(
      "data-invite-code",
      "invite123"
    );
  });

  test("should display the voting tracks returned by the API", async () => {
    await renderLoadedPage();

    expect(screen.getByText("Get Lucky")).toBeInTheDocument();
    expect(screen.getByText("One More Time")).toBeInTheDocument();

    expect(screen.getAllByText("Daft Punk")).toHaveLength(2);

    expect(
      screen.getByAltText("Pochette de Get Lucky")
    ).toHaveAttribute(
      "src",
      "https://example.com/get-lucky.jpg"
    );

    expect(screen.getByText("Pochette")).toBeInTheDocument();
  });

  test("should display the number of votes received by each track", async () => {
    await renderLoadedPage();

    expect(screen.getByText("1 vote")).toBeInTheDocument();
    expect(screen.getByText("2 votes")).toBeInTheDocument();
  });

  test("should display the number of tracks voted by the current user", async () => {
    await renderLoadedPage();

    expect(
      screen.getByText("Tu as voté pour 1 morceau sur 2.")
    ).toBeInTheDocument();
  });

  test("should display an empty message when there are no voting tracks", async () => {
    await renderLoadedPage(playlist, []);

    expect(
      screen.getByText(
        "Aucun morceau n'a encore été soumis au vote."
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText("Tu as voté pour 0 morceau sur 0.")
    ).toBeInTheDocument();
  });

  test("should display an error when loading the playlist fails", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => tracks,
      });

    render(<VoteTab />);

    expect(
      await screen.findByText(
        "Impossible de charger les morceaux à voter"
      )
    ).toBeInTheDocument();

    expect(screen.queryByTestId("header")).not.toBeInTheDocument();
  });

  test("should display a network error when fetching fails", async () => {
    fetch.mockRejectedValueOnce(new Error("Erreur réseau"));

    render(<VoteTab />);

    expect(
      await screen.findByText("Erreur réseau")
    ).toBeInTheDocument();
  });

  test("should submit a vote for a track and increase its vote count", async () => {
    await renderLoadedPage();

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        voted: true,
      }),
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Voter pour One More Time",
      })
    );

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(3);
    });

    expect(fetch).toHaveBeenNthCalledWith(
      3,
      "/api/playlists/playlist123/tracks/2/vote",
      {
        method: "POST",
      }
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Retirer mon vote pour One More Time",
        })
      ).toHaveAttribute("aria-pressed", "true");

      expect(screen.getByText("3 votes")).toBeInTheDocument();
    });

    expect(
      screen.getByText("Tu as voté pour 2 morceaux sur 2.")
    ).toBeInTheDocument();
  });

  test("should remove a vote from a track and decrease its vote count", async () => {
    await renderLoadedPage();

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        voted: false,
      }),
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Retirer mon vote pour Get Lucky",
      })
    );

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(3);
    });

    expect(fetch).toHaveBeenNthCalledWith(
      3,
      "/api/playlists/playlist123/tracks/1/vote",
      {
        method: "POST",
      }
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Voter pour Get Lucky",
        })
      ).toHaveAttribute("aria-pressed", "false");

      expect(screen.getByText("0 votes")).toBeInTheDocument();
    });

    expect(
      screen.getByText("Tu as voté pour 0 morceau sur 2.")
    ).toBeInTheDocument();
  });

  test("should submit a vote as a guest", async () => {
    mocks.useParams.mockReturnValue({
      id: undefined,
      code: "invite123",
    });

    await renderLoadedPage();

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        voted: true,
      }),
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Voter pour One More Time",
      })
    );

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(3);
    });

    expect(fetch).toHaveBeenNthCalledWith(
      3,
      "/api/invite/invite123/tracks/2/vote",
      {
        method: "POST",
      }
    );
  });

  test("should display an error when voting fails without changing the vote count", async () => {
    await renderLoadedPage();

    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        message: "La soirée n'est pas active",
      }),
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Voter pour One More Time",
      })
    );

    expect(
      await screen.findByText("La soirée n'est pas active")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Voter pour One More Time",
      })
    ).toHaveAttribute("aria-pressed", "false");

    expect(screen.getByText("2 votes")).toBeInTheDocument();
  });

  test("should disable the vote button while the request is pending", async () => {
    await renderLoadedPage();

    let resolveVote;

    fetch.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveVote = resolve;
      })
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Voter pour One More Time",
      })
    );

    expect(
      screen.getByRole("button", {
        name: "Voter pour One More Time",
      })
    ).toBeDisabled();

    resolveVote({
      ok: true,
      json: async () => ({
        voted: true,
      }),
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Retirer mon vote pour One More Time",
        })
      ).toBeEnabled();

      expect(screen.getByText("3 votes")).toBeInTheDocument();
    });
  });

  test("should not send multiple simultaneous votes for the same track", async () => {
    await renderLoadedPage();

    let resolveVote;

    fetch.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveVote = resolve;
      })
    );

    const voteButton = screen.getByRole("button", {
      name: "Voter pour One More Time",
    });

    fireEvent.click(voteButton);
    fireEvent.click(voteButton);

    expect(fetch).toHaveBeenCalledTimes(3);

    resolveVote({
      ok: true,
      json: async () => ({
        voted: true,
      }),
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Retirer mon vote pour One More Time",
        })
      ).toBeEnabled();

      expect(screen.getByText("3 votes")).toBeInTheDocument();
    });
  });
});
