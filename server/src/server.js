const mongoose = require('mongoose');
const config = require('./config');
const { compose } = require('./compose');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Keeps trying until MongoDB answers. The web server is already running, so people see a clear
// "database not reachable" message instead of a dead site, and everything recovers on its own.
async function connectForever() {
  for (;;) {
    try {
      await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
      console.log('MongoDB connected');
      return;
    } catch (err) {
      console.error(`MongoDB is not reachable (${err.message}). Trying again in 5 seconds...`);
      await sleep(5000);
    }
  }
}

async function main() {
  if (!config.mongoUri) throw new Error('MONGODB_URI is not set'); // a settings mistake: nothing can work, so stop
  mongoose.set('bufferCommands', false); // while disconnected, a database call fails at once instead of waiting 10 seconds

  const { server, simulator, llm, pushService } = compose({
    config,
    dbReady: () => mongoose.connection.readyState === 1,
    repos: {
      matches: require('./modules/matches/matches.repository'),
      predictions: require('./modules/predictions/predictions.repository'),
      chat: require('./modules/chat/chat.repository'),
      push: require('./modules/push/push.repository'),
      users: require('./modules/auth/auth.repository'),
    },
  });

  console.log(llm.enabled ? 'LLM enabled' : 'LLM_API_KEY not set: using template commentary and rule-based answers');
  console.log(pushService.enabled() ? 'Wicket push notifications enabled' : 'VAPID keys not set: wicket push disabled (in-app alerts still work)');
  console.log('Admins are created with: npm run seed:admin (first admin), then promoted from the Admin tab');

  server.listen(config.port, () => console.log(`Server listening on ${config.port}`));

  await connectForever();
  if (config.simEnabled) { simulator.start(); console.log(`Simulator running: 1 ball every ${config.simBallMs} ms`); }
}

main().catch((err) => { console.error('Startup failed:', err.message); process.exit(1); });
