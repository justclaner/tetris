import { useState } from "react";
import type { SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import FormInput from "../components/FormInput";
import axios from "axios";
import { handleApiError } from "../utils/helper";
import { BASE_SERVER_URL } from "../utils/config";

const Login = () => {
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
      navigate("/");
    } catch (error: unknown) {
      const parsedError = handleApiError(error);
      console.error(parsedError.status, parsedError.message);
      setError(parsedError.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-950 p-4 text-white">
      <form
        onSubmit={handleLogin}
        className="flex w-full max-w-sm flex-col gap-5"
      >
        <h1 className="text-center text-5xl font-bold">Tetris</h1>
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
        <button
          className="rounded-lg bg-white py-3 text-xl font-semibold text-black hover:bg-neutral-200 active:bg-neutral-300 disabled:opacity-40"
          type="submit"
          disabled={isLoggingIn}
        >
          {isLoggingIn ? "Logging in..." : "Login"}
        </button>
        {error && <p className="text-sm text-red-500">{error}</p>}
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
