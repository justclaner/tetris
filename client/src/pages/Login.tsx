import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { handleApiError } from "../utils/helper";
import { BASE_SERVER_URL } from "../utils/config";

const Login = () => {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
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
    <form
      onSubmit={handleLogin}
      className="flex flex-col flex-wrap gap-5 justify-center p-10 w-fit mx-auto mt-10 border border-black"
    >
      <h1 className="text-5xl text-center">Tetris</h1>
      <input
        className="px-2 py-1 text-3xl rounded-xl border border-black"
        type="text"
        placeholder="Username..."
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        autoComplete="username"
        required
      />
      <input
        className="px-2 py-1 text-3xl rounded-xl border border-black"
        type="password"
        placeholder="Password..."
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        required
      />
      <button
        className="px-2 py-1 text-3xl rounded-xl border border-black w-fit mx-auto disabled:opacity-50"
        type="submit"
        disabled={isLoggingIn}
      >
        {isLoggingIn ? "Logging in..." : "Login"}
      </button>
      {error && <p className="text-2xl text-red-500">{error}</p>}
    </form>
  );
};

export default Login;
