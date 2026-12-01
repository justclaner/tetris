import axios from "axios";
import { type SubmitEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import FormInput from "../components/FormInput";

import { useAuth } from "../context/auth";

import { BASE_SERVER_URL } from "../utils/config";
import { handleApiError } from "../utils/helper";

const Login = () => {
  const { refresh, playAsGuest } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [error, setError] = useState("");

  const handleLogin = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault(); // stop the browser from reloading the page

    if (isLoggingIn) {
      return;
    }
    setIsLoggingIn(true);
    setError("");

    try {
      await axios.post(
        `${BASE_SERVER_URL}/users/login`,
        { username, password },
        { withCredentials: true },
      );
      await refresh(); // refetches cookie before protected pages check it
      navigate("/");
    } catch (error: unknown) {
      const parsedError = handleApiError(error);
      console.error(parsedError.status, parsedError.message);
      setError(parsedError.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGuest = () => {
    playAsGuest();
    navigate("/");
  };

  return (
    <div className="page">
      {/* Login form */}
      <form
        onSubmit={handleLogin}
        className="flex w-full max-w-sm flex-col gap-5"
      >
        <h1 className="page-title">Tetris</h1>
        <FormInput
          type="text"
          placeholder="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          required
        />
        <FormInput
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
        <button className="btn-primary" type="submit" disabled={isLoggingIn}>
          {isLoggingIn ? "Logging in..." : "Login"}
        </button>
        {error && <p className="text-sm text-red-500">{error}</p>}

        {/* Play as a guest */}
        <button
          type="button"
          className="link-subtle text-center"
          onClick={handleGuest}
        >
          Or play as a guest
        </button>

        {/* Redirect to Signup page */}
        <p className="text-center text-sm text-neutral-400">
          No account?{" "}
          <Link className="underline hover:text-neutral-200" to="/signup">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Login;
