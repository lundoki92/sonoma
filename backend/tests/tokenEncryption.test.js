
process.env.SPOTIFY_TOKEN_ENCRYPTION_KEY =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

const { encryptToken, decryptToken } = await import(
  "../services/tokenEncryption.js"
);

describe("tokenEncryption", () => {
  describe("encryptToken", () => {
    test("should encrypt a token", () => {
      const token = "spotify-access-token";

      const encrypted = encryptToken(token);

      expect(encrypted).not.toBe(token);
      expect(typeof encrypted).toBe("string");
    });

    test("should return three parts separated by colons", () => {
      const encrypted = encryptToken("spotify-access-token");
      const parts = encrypted.split(":");

      expect(parts).toHaveLength(3);
      expect(parts[0]).toHaveLength(24);
      expect(parts[1]).toHaveLength(32);
      expect(parts[2]).not.toBe("");
    });

    test("should generate a different encrypted value each time", () => {
      const token = "spotify-access-token";

      expect(encryptToken(token)).not.toBe(encryptToken(token));
    });
  });

  describe("decryptToken", () => {
    test("should decrypt a token and return its original value", () => {
      const token = "spotify-access-token";

      expect(decryptToken(encryptToken(token))).toBe(token);
    });

    test("should throw an error if the encrypted token format is invalid", () => {
      expect(() => decryptToken("invalid-token")).toThrow(
        "Invalid encrypted token format"
      );
    });

    test("should reject a modified authentication tag", () => {
      const encrypted = encryptToken("spotify-access-token");
      const [iv, tag, data] = encrypted.split(":");

      const modifiedTag = `${tag[0] === "a" ? "b" : "a"}${tag.slice(1)}`;

      expect(() =>
        decryptToken(`${iv}:${modifiedTag}:${data}`)
      ).toThrow();
    });

    test("should reject modified encrypted data", () => {
      const encrypted = encryptToken("spotify-access-token");
      const [iv, tag, data] = encrypted.split(":");

      const modifiedData = `${data[0] === "a" ? "b" : "a"}${data.slice(1)}`;

      expect(() =>
        decryptToken(`${iv}:${tag}:${modifiedData}`)
      ).toThrow();
    });
  });
});
