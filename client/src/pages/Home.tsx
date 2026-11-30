import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DEFAULT_BOARD_CONFIG,
  MAX_BOARD_SIZE,
  MIN_BOARD_SIZE,
  type GameMode,
} from "../game/constants";
import { buildGameSearchParams, parseBoardDimension } from "../game/settings";
import DimensionInput from "../components/DimensionInput";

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
    <div className="flex min-h-screen items-center justify-center bg-neutral-950 p-4 text-white">
      <div className="flex w-full max-w-xl flex-col gap-8">
        {/* Game Title */}
        <h1 className="text-center text-5xl font-bold">Tetris</h1>

        {/* Game Modes */}
        <section className="flex flex-col gap-3">
          <h2 className="text-sm uppercase text-neutral-400">Game Mode</h2>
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
        <section className="flex flex-col gap-3">
          <h2 className="text-sm uppercase text-neutral-400">Board Size</h2>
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
              className="pb-2 text-sm text-neutral-400 underline hover:text-neutral-200 active:text-neutral-300"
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
          className="rounded-lg bg-white py-3 text-xl font-semibold text-black disabled:opacity-40 hover:bg-neutral-200 active:bg-neutral-300"
        >
          Play
        </button>
      </div>
    </div>
  );
};

export default Home;
