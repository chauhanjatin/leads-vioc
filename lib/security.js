import crypto from "node:crypto";

const SESSION_COOKIE = "vioc_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, storedPassword) {
  if (!storedPassword?.startsWith("scrypt$")) {
    return storedPassword === password;
  }

  const [, salt, storedHash] = storedPassword.split("$");
  if (!salt || !storedHash) return false;

  const actualHash = crypto.scryptSync(password, salt, 64);
  const expectedHash = Buffer.from(storedHash, "hex");
  return (
    actualHash.length === expectedHash.length &&
    crypto.timingSafeEqual(actualHash, expectedHash)
  );
}

function getSessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }

  if (process.env.NODE_ENV !== "production") {
    if (!globalThis.__viocDevSessionSecret) {
      globalThis.__viocDevSessionSecret = crypto.randomBytes(32).toString("hex");
      console.warn(
        "ADMIN_SESSION_SECRET is missing or shorter than 32 characters; using an ephemeral development session secret."
      );
    }
    return globalThis.__viocDevSessionSecret;
  }

  throw new Error("ADMIN_SESSION_SECRET must be at least 32 characters");
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function sign(value) {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("base64url");
}

export function createAdminSession(admin) {
  const payload = encode({
    adminId: admin.admin_id,
    username: admin.username,
    role: admin.role,
    expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
  });
  return `${payload}.${sign(payload)}`;
}

export function verifyAdminSession(token) {
  if (!token) return null;

  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expectedSignature = sign(payload);
  const actual = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);
  if (
    actual.length !== expected.length ||
    !crypto.timingSafeEqual(actual, expected)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString());
    return session.expiresAt > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export function getAdminSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export { SESSION_COOKIE };