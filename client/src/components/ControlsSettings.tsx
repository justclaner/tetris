import { useEffect, useState } from "react";

import SettingsSection from "./SettingsSection";

import { useSettings } from "../context/settings";
import {
  ACTION_LABELS,
  CONTROL_ACTIONS,
  type ControlAction,
  type Controls,
  DEFAULT_CONTROLS,
  formatKeyCode,
  getActionForCode,
  MAX_KEYS_PER_ACTION,
} from "../game/controls";
import { handleApiError } from "../utils/helper";

interface SlotTarget {
  action: ControlAction;
  slot: number;
}

interface Message {
  kind: "error" | "saved";
  text: string;
}

const SLOT_INDEXES = [...Array(MAX_KEYS_PER_ACTION).keys()];

const ControlsSettings = () => {
  const { controls, saveControls } = useSettings();

  // null means "no unsaved edits"; what's shown is `draft ?? controls`
  const [draft, setDraft] = useState<Controls | null>(null);
  const [capturing, setCapturing] = useState<SlotTarget | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const displayed = draft ?? controls;

  // While a slot is waiting for a key, the next keydown anywhere is the new binding
  useEffect(() => {
    if (capturing === null) {
      return;
    }
    const { action, slot } = capturing;

    const finishCapture = () => {
      setCapturing(null);
      // Otherwise a Space keyup could "click" the still-focused slot button
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat || event.code === "") {
        return;
      }

      // The game ignores key events with these modifiers held
      if (event.ctrlKey || event.metaKey || event.altKey) {
        setMessage({
          kind: "error",
          text: "Ctrl, Alt, and Meta can't be used as game keys",
        });
        finishCapture();
        return;
      }

      // Esc unbinds the slot being edited (an action must keep at least one key)
      if (event.code === "Escape") {
        const keys = displayed[action];
        if (slot >= keys.length) {
          finishCapture();
          return;
        }
        if (keys.length === 1) {
          setMessage({
            kind: "error",
            text: `${ACTION_LABELS[action]} needs at least one key`,
          });
          finishCapture();
          return;
        }

        setDraft({
          ...displayed,
          [action]: keys.filter((_unused, index) => index !== slot),
        });
        setMessage(null);
        finishCapture();
        return;
      }

      const owner = getActionForCode(displayed, event.code);
      const isSameSlot =
        owner === action && displayed[action][slot] === event.code;
      if (owner !== null && !isSameSlot) {
        setMessage({
          kind: "error",
          text: `${formatKeyCode(event.code)} is already used for ${ACTION_LABELS[owner]}`,
        });
        finishCapture();
        return;
      }

      const keys = [...displayed[action]];
      keys[Math.min(slot, keys.length)] = event.code;
      setDraft({ ...displayed, [action]: keys });
      setMessage(null);
      finishCapture();
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [capturing, displayed]);

  const handleSave = async () => {
    if (draft === null || isSaving) {
      return;
    }
    setIsSaving(true);
    setMessage(null);

    try {
      await saveControls(draft);
      setDraft(null);
      setMessage({ kind: "saved", text: "Controls saved" });
    } catch (error: unknown) {
      setMessage({ kind: "error", text: handleApiError(error).message });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SettingsSection title="Controls">
      <p className="text-xs text-neutral-500">
        Click a slot, then press a key (Esc to unbind). Click elsewhere to
        cancel.
      </p>

      <ul className="flex flex-col gap-2">
        {CONTROL_ACTIONS.map((action) => {
          const keys = displayed[action];
          return (
            <li
              key={action}
              className="flex items-center justify-between gap-4 rounded-lg border border-neutral-700 p-3"
            >
              <span>{ACTION_LABELS[action]}</span>
              <div className="flex items-center gap-2">
                {SLOT_INDEXES.map((slot) => {
                  const isCapturing =
                    capturing?.action === action && capturing.slot === slot;
                  const isBound = slot < keys.length;
                  return (
                    <div key={slot} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setCapturing({ action, slot })}
                        onBlur={() => {
                          if (isCapturing) {
                            setCapturing(null);
                          }
                        }}
                        className={`min-w-20 rounded border px-3 py-1 text-sm transition ${
                          isCapturing
                            ? "border-white bg-neutral-800"
                            : "border-neutral-700 hover:border-neutral-500"
                        }`}
                      >
                        {isCapturing
                          ? "Press a key…"
                          : isBound
                            ? formatKeyCode(keys[slot])
                            : "Unbound"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>

      <button
        className="btn-primary"
        disabled={draft === null || isSaving}
        onClick={handleSave}
      >
        {isSaving ? "Saving..." : "Save"}
      </button>

      {message !== null && (
        <p
          className={`text-sm ${
            message.kind === "error" ? "text-red-500" : "text-neutral-400"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="flex gap-4">
        <button
          type="button"
          className="link-subtle"
          onClick={() => {
            setDraft(DEFAULT_CONTROLS);
            setMessage(null);
          }}
        >
          Reset to Defaults
        </button>
        {draft !== null && (
          <button
            type="button"
            className="link-subtle"
            onClick={() => {
              setDraft(null);
              setMessage(null);
            }}
          >
            Discard Changes
          </button>
        )}
      </div>
    </SettingsSection>
  );
};

export default ControlsSettings;
