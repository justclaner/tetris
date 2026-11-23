import { memo } from "react";

interface CellProps {
  color?: string | null;
  ghost?: boolean;
}

const Cell = memo(({ color, ghost = false }: CellProps) => {
  // color === "" means clear
  if (color === null) {
    // Empty cell
    return (
      <div className="aspect-square border border-neutral-800 bg-neutral-900" />
    );
  }

  return (
    <div
      className={`aspect-square border ${
        ghost ? "border-white/40 opacity-30" : "border-black/30"
      }`}
      style={{ backgroundColor: color }}
    />
  );
});

export default Cell;
