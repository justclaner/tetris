import { Link } from "react-router-dom";

import ControlsSettings from "../components/ControlsSettings";

import { useAuth } from "../context/auth";

const Settings = () => {
  const { state } = useAuth();

  if (state.status !== "authenticated") {
    return (
      <div className="page">
        <div className="flex flex-col items-center gap-4">
          <h1 className="page-title">Settings</h1>
          <p className="text-neutral-400">Log in to change your settings.</p>
          <Link className="link-subtle" to="/login">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page items-start">
      <div className="flex w-full max-w-xl flex-col gap-8">
        <h1 className="page-title">Settings</h1>

        <ControlsSettings />
        {/* TODO (future): <AccountSettings />, <HandlingSettings /> */}

        <Link className="link-subtle text-center" to="/">
          Back to Menu
        </Link>
      </div>
    </div>
  );
};

export default Settings;
