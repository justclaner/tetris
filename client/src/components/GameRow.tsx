import type { GameRecord, SavedGameStats } from "../api/games";
import type { EndReason, GameMode } from "../game/constants";
import { formatDate, formatDuration } from "../utils/format";

const MODE_LABELS: Record<GameMode, string> = {
  sprint40: "Sprint",
  endless: "Endless",
  versus: "Versus",
};

const END_REASON_LABELS: Record<EndReason, string> = {
  completed: "Completed",
  topout: "Topped out",
  quit: "Quit",
};

interface GameRowProps {
  game: GameRecord;
  stats: SavedGameStats;
}

const GameRow = ({ game, stats }: GameRowProps) => {
  const isCompletedSprint =
    game.mode === "sprint40" && game.endReason === "completed";
  const headline = isCompletedSprint
    ? formatDuration(stats.timeMs)
    : `${stats.score.toLocaleString()} pts`;

  return (
    <li className="flex items-center justify-between gap-6 rounded-lg border border-neutral-700 p-4">
      <div>
        <h3 className="text-lg font-semibold">{MODE_LABELS[game.mode]}</h3>
        <p className="text-sm text-neutral-400">
          {formatDate(game.createdAt)} - {game.boardConfig.width}×
          {game.boardConfig.height} board
        </p>
      </div>
      <div className="text-right tabular-nums">
        <p className="text-lg font-semibold">{headline}</p>
        <p className="text-sm text-neutral-400">
          {END_REASON_LABELS[game.endReason]} - {stats.lines} lines -{" "}
          {formatDuration(stats.timeMs)}
        </p>
      </div>
    </li>
  );
};

export default GameRow;
