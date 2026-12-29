import { app } from './index.js';

const required = [
  'JWT_SECRET',
  'SPOTIFY_CLIENT_ID',
  'SPOTIFY_CLIENT_SECRET',
  'FRONTEND_URL',
  'BACKEND_URL',
  'SPOTIFY_TOKEN_ENCRYPTION_KEY'
];
const missing = required.filter(k => !process.env[k]);

if (missing.length > 0) {
  console.error(`Variables manquantes : ${missing.join(', ')}`);
  console.error('Copie .env.example vers .env et remplis les valeurs.');
  process.exit(1); // Arrêt propre avec message explicite
}

const port = process.env.PORT ?? 3000;
const serverUrl = process.env.RENDER_EXTERNAL_URL ?? `http://localhost:${port}`;

app.listen(port, '0.0.0.0', () => {
  console.log(`API Sonoma sur ${serverUrl}`);
});