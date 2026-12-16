// Local server (development and tests). On Vercel, api/index.js serves the same app.
const app = require('./app');
const db = require('./db');
const videoQueue = require('./video-queue');

const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || '127.0.0.1';

db.ready().then(
  () => {
    app.listen(PORT, HOST, () => {
      console.log(`Seven Summits Lounge running on http://${HOST}:${PORT}`);
      videoQueue.start();
    });
  },
  (err) => {
    console.error(err.message);
    process.exit(1);
  }
);
