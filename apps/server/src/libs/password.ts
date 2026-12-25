export async function hashPassword(password: string) {
  return Bun.password.hash(password, {
    algorithm: "argon2id"
  });
}

export async function verifyPassword(password: string, hash: string) {
  return Bun.password.verify(password, hash);
}

export function generateToken() {
  return crypto.getRandomValues(new Uint8Array(32)).toHex();
}

export function hashToken(token: string) {
  return Bun.SHA256.hash(token, "hex");
}