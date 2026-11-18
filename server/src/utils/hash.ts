import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

export const getHashedString = async (string: string) => {
  try {
    return await bcrypt.hash(string, SALT_ROUNDS);
  } catch (e: unknown) {
    return string;
  }
};

export const compareToHash = async (string: string, hash: string) => {
  try {
    return await bcrypt.compare(string, hash);
  } catch (e: unknown) {
    return false;
  }
};
