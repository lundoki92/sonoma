
import crypto from "node:crypto";

// Retrieve the encryption key from the backend .env file.
const KEY = Buffer.from(
  process.env.SPOTIFY_TOKEN_ENCRYPTION_KEY,
  "hex"
);

// Check that the encryption key is exactly 32 bytes.
if (KEY.length !== 32) {
  throw new Error(
    "Spotify encryption key must be 32 bytes"
  );
}

// ENCRYPTION
export function encryptToken(value) {
  // Generate a unique initialization vector.
  const iv = crypto.randomBytes(12);

  // Create the AES-256-GCM cipher.
  const cipher = crypto.createCipheriv(
    "aes-256-gcm",
    KEY,
    iv
  );

  // Encrypt the token.
  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);

  // Retrieve the authentication tag.
  const tag = cipher.getAuthTag();

  // Return the encrypted token.
  return [
    iv.toString("hex"),
    tag.toString("hex"),
    encrypted.toString("hex"),
  ].join(":");
}

// DECRYPTION
export function decryptToken(value) {
  // Separate the encrypted data.
  const [ivHex, tagHex, encryptedHex] = value.split(":");

  if (!ivHex || !tagHex || !encryptedHex) {
    throw new Error("Invalid encrypted token format");
  }

  // Recreate the decipher.
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    KEY,
    Buffer.from(ivHex, "hex")
  );

  // Verify the authentication tag.
  decipher.setAuthTag(
    Buffer.from(tagHex, "hex")
  );

  // Decrypt the token.
  const decrypted = Buffer.concat([
    decipher.update(
      Buffer.from(encryptedHex, "hex")
    ),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}
