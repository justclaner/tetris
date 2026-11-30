import React from "react";
import { parseBoardDimension } from "../game/settings";
import { MIN_BOARD_SIZE, MAX_BOARD_SIZE } from "../game/constants";

interface DimensionInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

const DimensionInput = ({ label, value, onChange }: DimensionInputProps) => {
  const isValid = parseBoardDimension(value) !== null;
  return (
    <label className="flex flex-col gap-1 text-sm text-neutral-400">
      {label}
      <input
        type="number"
        className={`w-24 rounded border bg-neutral-900 px-2 py-1 text-lg text-white ${isValid ? "border-neutral-700" : "border-red-500"}`}
        inputMode="numeric"
        min={MIN_BOARD_SIZE}
        max={MAX_BOARD_SIZE}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
};

export default DimensionInput;
