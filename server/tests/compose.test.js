const test = require("node:test");
const assert = require("node:assert");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const config = require("../src/config");
const { compose } = require("../src/compose");
const { useUserLoader } = require("../src/middleware/auth");
const { fakeMatchesRepo, fakePredictionsRepo } = require("./helpers/fakes");

// The real wiring (compose.js) with in-memory repositories instead of MongoDB
test("compose: admin routes are wired, and the role is read from the users repository", async () => {
  const users = {
    findById: async (id) =>
      ({
        owner: { _id: "owner", name: "Owner", role: "admin", isOwner: true },
        fan: { _id: "fan", name: "F", role: "fan" },
      })[id] || null,
    listUsers: async () => [
      { _id: "fan", name: "F", email: "f@x.com", role: "fan" },
    ],
  };
  const { app, hub } = compose({
    config,
    repos: {
      matches: fakeMatchesRepo(),
      predictions: fakePredictionsRepo(),
      chat: { recent: async () => [] },
      push: {},
      users,
    },
  });
  const as = (id, role) => ({
    Authorization: `Bearer ${jwt.sign({ id, role }, config.jwtSecret)}`,
  });
  try {
    assert.strictEqual((await request(app).get("/api/health")).status, 200);
    assert.strictEqual(
      (await request(app).get("/api/admin/users")).status,
      401,
    );
    assert.strictEqual(
      (await request(app).get("/api/admin/users").set(as("fan", "admin")))
        .status,
      403,
    ); // token says admin, database says fan
    const ok = await request(app)
      .get("/api/admin/users")
      .set(as("owner", "fan")); // token says fan, database says admin
    assert.deepStrictEqual([ok.status, ok.body[0].name], [200, "F"]);
  } finally {
    useUserLoader(null);
    hub.close();
  }
});
