import axios from "axios";

import { BASE_SERVER_URL } from "../utils/config";

export interface AuthUser {
  _id: string;
  username: string;
  email: string;
}

// These will return rejected promises on errors

export const fetchCurrentUser = async (): Promise<AuthUser> => {
  const response = await axios.get<AuthUser>(
    `${BASE_SERVER_URL}/users/current`,
    {
      withCredentials: true,
    },
  );

  return response.data;
};

export const logoutUser = async (): Promise<void> => {
  await axios.post(`${BASE_SERVER_URL}/users/logout`, undefined, {
    withCredentials: true,
  });
};
