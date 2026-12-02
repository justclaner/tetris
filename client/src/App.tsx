import { BrowserRouter, Route, Routes } from "react-router-dom";

import ProtectedLayout from "./components/ProtectedLayout";

import { AuthProvider } from "./context/AuthProvider";

import Game from "./pages/Game";
import GameHistory from "./pages/GameHistory";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/play" element={<Game />} />
            <Route path="/history" element={<GameHistory />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
