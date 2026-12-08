import { Link } from "react-router-dom";
import { FiSettings } from "react-icons/fi";

import { useAuth } from "../context/auth";

const Navbar = () => {
  const { state, logout } = useAuth();
  const isGuest = state.status === "guest";
  const username =
    state.status === "authenticated" ? state.user.username : "Guest";

  return (
    <nav className="flex items-center justify-between border-b border-neutral-800 bg-neutral-950 px-6 py-3 text-white">
      <Link to="/" className="text-xl font-bold">
        Tetris
      </Link>
      <div className="flex items-center gap-4">
        <span className="text-sm text-neutral-400">
          {isGuest ? "Playing as " : "Logged in as "}
          <span className="font-semibold text-white">{username}</span>
        </span>
        {isGuest ? (
          <Link className="link-subtle" to="/login">
            Log in
          </Link>
        ) : (
          <button className="link-subtle" onClick={logout}>
            Log out
          </button>
        )}
        <Link
          to="/settings"
          aria-label="Settings"
          title="Settings"
          className="text-neutral-400 hover:text-neutral-200 active:text-neutral-300"
        >
          <FiSettings className="size-6" />
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
