import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { handleApiError } from "../utils/helper";
import { BASE_SERVER_URL } from "../utils/config";

const Signup = () => {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSigningUp, setIsSigningUp] = useState(false);

  const [error, setError] = useState("");

  const handleSignUp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // stop the browser from reloading the page

    if (isSigningUp) {
      return;
    }
    if (password !== confirmPassword) {
      return setError("Passwords must match!");
    }
    setIsSigningUp(true);
    setError("");

    try {
      await axios.post(
        `${BASE_SERVER_URL}/users/register`,
        { username, email, password },
        { withCredentials: true },
      );
      navigate("/login");
    } catch (error: unknown) {
      const parsedError = handleApiError(error);
      console.error(parsedError.status, parsedError.message);
      setError(parsedError.message);
    } finally {
      setIsSigningUp(false);
    }
  };

  return (
    <form
      onSubmit={handleSignUp}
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
        minLength={3}
        maxLength={20}
        pattern="[a-zA-Z0-9_]+"
        title="Letters, numbers, and underscores only"
        required
      />
      <input
        className="px-2 py-1 text-3xl rounded-xl border border-black"
        type="email"
        placeholder="Email..."
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        required
      />
      <input
        className="px-2 py-1 text-3xl rounded-xl border border-black"
        type="password"
        placeholder="Password..."
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
        minLength={8}
        required
      />
      <input
        className="px-2 py-1 text-3xl rounded-xl border border-black"
        type="password"
        placeholder="Confirm password..."
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        autoComplete="new-password"
        required
      />
      <button
        className="px-2 py-1 text-3xl rounded-xl border border-black w-fit mx-auto disabled:opacity-50"
        type="submit"
        disabled={isSigningUp}
      >
        {isSigningUp ? "Signing up..." : "Sign Up"}
      </button>
      {error && <p className="text-2xl text-red-500">{error}</p>}
    </form>
  );
};

export default Signup;
