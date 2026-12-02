import { Navigate, Outlet } from "react-router-dom";

import Navbar from "./Navbar";

import { useAuth } from "../context/auth";

const ProtectedLayout = () => {
  const { state } = useAuth();

  if (state.status === "loading") {
    return <div className="page text-neutral-400">Loading...</div>;
  }
  if (state.status === "anonymous") {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
};

export default ProtectedLayout;
