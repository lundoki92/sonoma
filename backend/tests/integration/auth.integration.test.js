
import request from "supertest";
import { describe, it, expect, beforeEach, afterAll } from "@jest/globals";
import { app } from "../../server/index.js";
import db from "../../server/db.js";

describe("/api/auth", () => {
  beforeEach(async () => {
    await db.query("DELETE FROM users");
  });

  afterAll(async () => {
    await db.end();
  });

  describe("POST /register", () => {
    it("crée un utilisateur et renvoie 201", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({
          username: "nas",
          email: "nas@gmail.com",
          password: "password123",
        })
        .expect("Content-Type", /json/)
        .expect(201);

      expect(res.body.user).toMatchObject({
        id: expect.any(Number),
        username: "nas",
        email: "nas@gmail.com",
      });

      expect(res.body.user).not.toHaveProperty("password_hash");
    });
  });
});
