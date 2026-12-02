import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import DimensionInput from "../components/DimensionInput";

import {
  DEFAULT_BOARD_CONFIG,
  type GameMode,
  MAX_BOARD_SIZE,
  MIN_BOARD_SIZE,
} from "../game/constants";
import { buildGameSearchParams, parseBoardDimension } from "../game/settings";

interface ModeOption {
  mode: GameMode;
  title: string;
  description: string;
  available: boolean;
}

const MODE_OPTIONS: readonly ModeOption[] = [
  {
    mode: "sprint40",
    title: "Sprint",
    description: "Clear 40 lines as fast as possible!",
    available: true,
  },
  {
    mode: "endless",
    title: "Endless",
    description: "Survive as long as possible!",
    available: true,
  },
  {
    mode: "versus",
    title: "Versus (Coming Soon)",
    description: "Play against an opponent!",
    available: false,
  },
];

const Home = () => {
  const navigate = useNavigate();

  const [selectedMode, setSelectedMode] = useState<GameMode>("endless");
  const [widthInput, setWidthInput] = useState(
    String(DEFAULT_BOARD_CONFIG.width),
  );
  const [heightInput, setHeightInput] = useState(
    String(DEFAULT_BOARD_CONFIG.height),
  );

  // Recomputed on each render
  const width = parseBoardDimension(widthInput);
  const height = parseBoardDimension(heightInput);
  const canPlay = width !== null && height !== null;

  const handleReset = () => {
    setWidthInput(String(DEFAULT_BOARD_CONFIG.width));
    setHeightInput(String(DEFAULT_BOARD_CONFIG.height));
  };

  const handlePlay = () => {
    if (width === null || height === null) {
      return;
    }

    const searchParams = buildGameSearchParams({
      mode: selectedMode,
      board: { width, height },
    });

    navigate(`/play?${searchParams}`);
  };

  return (
    <div className="page gap-6">
      <div className="flex w-full max-w-xl flex-col gap-8">
        {/* Game Title */}
        <h1 className="page-title">Tetris</h1>

        {/* Game Modes */}
        <section className="flex flex-col gap-3">
          <h2 className="section-label">Game Mode</h2>
          {MODE_OPTIONS.map((option) => {
            const isSelected = option.mode === selectedMode;

            return (
              <button
                key={option.mode}
                disabled={!option.available}
                aria-pressed={isSelected}
                onClick={() => setSelectedMode(option.mode)}
                className={`rounded-lg border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  isSelected
                    ? "border-white bg-neutral-800"
                    : "border-neutral-700 hover:border-neutral-500"
                }`}
              >
                <h3 className="text-lg font-semibold">{option.title}</h3>
                <p className="text-sm text-neutral-400">{option.description}</p>
              </button>
            );
          })}
        </section>

        {/* Board Settings */}
        <section className="section-label">
          <h2 className="text-lg font-bold uppercase text-neutral-400">
            Board Size
          </h2>
          <div className="flex items-end gap-4">
            <DimensionInput
              label="Width"
              value={widthInput}
              onChange={setWidthInput}
            />
            <DimensionInput
              label="Height"
              value={heightInput}
              onChange={setHeightInput}
            />
            {/* Reset to Defaults */}
            <button
              type="button"
              className="link-subtle pb-2"
              onClick={handleReset}
            >
              Reset to Defaults
            </button>
          </div>

          <p className="text-xs text-neutral-500">
            Both dimensions must be whole numbers between {MIN_BOARD_SIZE} and{" "}
            {MAX_BOARD_SIZE} inclusive!
          </p>
        </section>

        {/* Play button */}
        <button
          disabled={!canPlay}
          onClick={handlePlay}
          className="btn-primary"
        >
          Play
        </button>

        <Link className="link-subtle text-center" to="/history">
          View Game History
        </Link>
      </div>
    </div>
  );
};

export default Home;
