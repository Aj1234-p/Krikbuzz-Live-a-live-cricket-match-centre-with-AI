const test = require("node:test");
const assert = require("node:assert");
const request = require("supertest");
const { createApp } = require("../src/app");
const errorHandler = require("../src/middleware/errorHandler");

test("database down: health stays 200, every other API call says 503 with a clear code", async () => {
  let up = false;
  const app = createApp({
    dbReady: () => up,
    matchesService: {
      list: async () => [],
      get: async () => ({}),
      ballsSince: async () => [],
    },
    simulator: { matchId: "demo" },
  });
  assert.strictEqual((await request(app).get("/api/health")).status, 200);
  const down = await request(app).get("/api/matches");
  assert.deepStrictEqual(
    [down.status, down.body.code],
    [503, "db_unavailable"],
  );
  assert.strictEqual(
    (
      await request(app)
        .post("/api/auth/login")
        .send({ email: "a@b.com", password: "x" })
    ).status,
    503,
  );
  up = true; // the database comes back: no restart needed
  assert.strictEqual((await request(app).get("/api/matches")).status, 200);
});

test("a database error that escapes is reported as 503, not as a mysterious 500", () => {
  const res = {
    status(c) {
      this.code = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
  errorHandler(
    Object.assign(new Error("Server selection timed out"), {
      name: "MongooseServerSelectionError",
    }),
    {},
    res,
    () => {},
  );
  assert.deepStrictEqual([res.code, res.body.code], [503, "db_unavailable"]);
  assert.ok(
    errorHandler.isDbDown(
      new Error(
        "Cannot call users.findOne() before initial connection is complete",
      ),
    ),
  );
  assert.ok(!errorHandler.isDbDown(new Error("Validation failed")));
});
