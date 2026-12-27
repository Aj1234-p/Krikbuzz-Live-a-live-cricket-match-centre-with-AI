// Last middleware: turns thrown errors into clean JSON responses
const DB_DOWN = /MongooseServerSelectionError|MongoServerSelectionError|MongoNetworkError|MongoNotConnectedError|buffering timed out|before initial connection is complete|ECONNREFUSED|ENOTFOUND|querySrv/i;
const isDbDown = (err) => DB_DOWN.test(`${err.name} ${err.message}`);

module.exports = (err, req, res, next) => {
  if (!err.status && isDbDown(err)) {
    return res.status(503).json({ error: 'The database is not reachable right now. Please try again in a moment.', code: 'db_unavailable' });
  }
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (err.code === 11000) return res.status(409).json({ error: 'Already exists' }); // Mongo duplicate key
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
module.exports.isDbDown = isDbDown;
