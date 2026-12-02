import { beforeEach, afterAll } from "@jest/globals";
import { db } from '../../server/db.js';

// Chaque test part d'une base vide
beforeEach(async () => {
  await db.query('DELETE FROM users');
});

// Ferme le pool pour que Vitest puisse se terminer
afterAll(async () => {
  await db.end();
});