import axios from "axios";

import { type Controls, DEFAULT_CONTROLS } from "../game/controls";
import { BASE_SERVER_URL } from "../utils/config";

export interface UserSettings {
  controls: Controls;
}

interface RawSettings {
  controls?: Partial<Controls>;
}

// Defaults fill anything the server didn't send
const normalize = (raw: RawSettings): UserSettings => ({
  controls: { ...DEFAULT_CONTROLS, ...raw.controls },
});

export const fetchSettings = async (): Promise<UserSettings> => {
  const response = await axios.get<RawSettings>(`${BASE_SERVER_URL}/settings`, {
    withCredentials: true,
  });
  return normalize(response.data);
};

export const saveSettings = async (
  update: Partial<UserSettings>,
): Promise<UserSettings> => {
  const response = await axios.put<RawSettings>(
    `${BASE_SERVER_URL}/settings`,
    update,
    { withCredentials: true },
  );
  return normalize(response.data);
};
