import { useState } from "react";
import type { SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import FormInput from "../components/FormInput";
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

  const handleSignUp = async (e: SubmitEvent<HTMLFormElement>) => {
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
    <div className="flex min-h-screen items-center justify-center bg-neutral-950 p-4 text-white">
      <form
        onSubmit={handleSignUp}
        className="flex w-full max-w-sm flex-col gap-5"
      >
        <h1 className="text-center text-5xl font-bold">Tetris</h1>
        <FormInput
          type="text"
          placeholder="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          minLength={3}
          maxLength={20}
          pattern="[a-zA-Z0-9_]+"
          title="Letters, numbers, and underscores only"
          required
        />
        <FormInput
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
        <FormInput
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />
        <FormInput
          type="password"
          placeholder="Confirm password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
          required
        />
        <button
          className="rounded-lg bg-white py-3 text-xl font-semibold text-black hover:bg-neutral-200 active:bg-neutral-300 disabled:opacity-40"
          type="submit"
          disabled={isSigningUp}
        >
          {isSigningUp ? "Signing up..." : "Sign Up"}
        </button>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <p className="text-center text-sm text-neutral-400">
          Already have an account?{" "}
          <Link className="underline hover:text-neutral-200" to="/login">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Signup;
