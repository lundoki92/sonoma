
import { NavLink } from "react-router";
import "./BottomNav.css";

export default function BottomNav({ playlistId, inviteCode }) {
  const isGuest = Boolean(inviteCode);

  // Proposer
  const proposePath = isGuest
    ? `/join/${inviteCode}/playlist`
    : `/playlist/${playlistId}`;

  // Voter
  const votePath = isGuest
    ? `/join/${inviteCode}/vote`
    : `/playlist/${playlistId}/vote`;

  // En écoute
  const listenPath = isGuest
    ? `/join/${inviteCode}/listen`
    : `/playlist/${playlistId}/listen`;

  return (
    <nav className="bottom-nav">

      {/* PROPOSER */}
      <NavLink
        to={proposePath}
        end
        className={({ isActive }) =>
          `nav-item ${isActive ? "active" : ""}`
        }
      >
        <div className="nav-icon-wrapper">
          <i className="fa-solid fa-plus nav-icon"></i>
        </div>
        <span className="nav-label">Proposer</span>
      </NavLink>

      {/* VOTER */}
      <NavLink
        to={votePath}
        end
        className={({ isActive }) =>
          `nav-item ${isActive ? "active" : ""}`
        }
      >
        <div className="nav-icon-wrapper">
          <i className="fa-solid fa-fire nav-icon"></i>
        </div>
        <span className="nav-label">Voter</span>
      </NavLink>

      {/* EN ÉCOUTE */}
      <NavLink
        to={listenPath}
        end
        className={({ isActive }) =>
          `nav-item ${isActive ? "active" : ""}`
        }
      >
        <div className="nav-icon-wrapper">
          <i className="fa-solid fa-music nav-icon"></i>
        </div>
        <span className="nav-label">En écoute</span>
      </NavLink>

    </nav>
  );
}
