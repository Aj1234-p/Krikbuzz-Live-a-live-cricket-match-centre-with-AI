const test = require("node:test");
const assert = require("node:assert");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const config = require("../src/config");
const { createApp } = require("../src/app");
const { useUserLoader } = require("../src/middleware/auth");
const { createAdminService } = require("../src/modules/admin/admin.service");
const { createUserCache } = require("../src/modules/auth/userCache");
const { seedOwner } = require("../src/modules/auth/seed");
const authRepo = require("../src/modules/auth/auth.repository");
const authService = require("../src/modules/auth/auth.service");

const seedUsers = () => [
  {
    _id: "owner",
    name: "Owner",
    email: "owner@x.com",
    role: "admin",
    isOwner: true,
  },
  { _id: "admin2", name: "Second", email: "second@x.com", role: "admin" },
  { _id: "fan1", name: "Asha", email: "asha@x.com", role: "fan" },
  {
    _id: "fan2",
    name: "Ravi",
    email: "ravi@x.com",
    role: "fan",
    suspended: true,
  },
];
function fakeUsersRepo(list = seedUsers()) {
  const users = new Map(list.map((u) => [u._id, { ...u }]));
  return {
    users,
    findById: async (id) => (users.get(id) ? { ...users.get(id) } : null),
    listUsers: async ({ search = "" }) =>
      [...users.values()]
        .filter((u) =>
          `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()),
        )
        .map((u) => ({ ...u, passwordHash: "SECRET" })),
    setRole: async (id, role) => {
      users.get(id).role = role;
      return { ...users.get(id) };
    },
    setSuspended: async (id, s) => {
      users.get(id).suspended = s;
      return { ...users.get(id) };
    },
  };
}
const rejects = (p, status) => assert.rejects(p, (e) => e.status === status);
const actor = (id) => ({ id });

test("promote and remove admin; each change clears the cache", async () => {
  const repo = fakeUsersRepo();
  const changed = [];
  const svc = createAdminService({
    repo,
    onUserChanged: (id) => changed.push(id),
  });
  assert.strictEqual(
    (await svc.setRole(actor("owner"), "fan1", "admin")).role,
    "admin",
  );
  assert.strictEqual(
    (await svc.setRole(actor("owner"), "admin2", "fan")).role,
    "fan",
  );
  assert.deepStrictEqual(changed, ["fan1", "admin2"]);
  assert.strictEqual(
    (await svc.setRole(actor("owner"), "fan1", "admin")).role,
    "admin",
  ); // same again: no change
  assert.strictEqual(changed.length, 2);
});
test("role rules: not yourself, not the owner, no suspended fan, valid role only", async () => {
  const svc = createAdminService({ repo: fakeUsersRepo() });
  await rejects(svc.setRole(actor("admin2"), "admin2", "fan"), 403); // own role
  await rejects(svc.setRole(actor("admin2"), "owner", "fan"), 403); // owner is protected
  await rejects(svc.setRole(actor("owner"), "fan2", "admin"), 409); // suspended fan
  await rejects(svc.setRole(actor("owner"), "fan1", "superuser"), 400);
  await rejects(svc.setRole(actor("owner"), "nobody", "admin"), 404);
});
test("suspend rules: fans only, never yourself, never an admin or the owner", async () => {
  const svc = createAdminService({ repo: fakeUsersRepo() });
  assert.strictEqual(
    (await svc.setSuspended(actor("owner"), "fan1", true)).suspended,
    true,
  );
  assert.strictEqual(
    (await svc.setSuspended(actor("owner"), "fan2", false)).suspended,
    false,
  );
  await rejects(svc.setSuspended(actor("admin2"), "admin2", true), 403);
  await rejects(svc.setSuspended(actor("admin2"), "owner", true), 403);
  await rejects(svc.setSuspended(actor("owner"), "admin2", true), 409);
  await rejects(svc.setSuspended(actor("owner"), "fan1", "yes"), 400);
});
test("the user list never contains password hashes", async () => {
  const list = await createAdminService({ repo: fakeUsersRepo() }).list("");
  assert.ok(list.length === 4 && list.every((u) => !("passwordHash" in u)));
  assert.deepStrictEqual(
    (await createAdminService({ repo: fakeUsersRepo() }).list("ASHA")).map(
      (u) => u.name,
    ),
    ["Asha"],
  );
});

test("routes: the role comes from the DATABASE, suspended users are stopped, fans get 403", async () => {
  const repo = fakeUsersRepo();
  const cache = createUserCache({ repo, ttlMs: 60000 });
  useUserLoader(cache.load);
  const app = createApp({
    adminService: createAdminService({ repo, onUserChanged: cache.invalidate }),
  });
  const token = (id, role) => ({
    Authorization: `Bearer ${jwt.sign({ id, role, name: id }, config.jwtSecret)}`,
  });
  try {
    assert.strictEqual(
      (await request(app).get("/api/admin/users")).status,
      401,
    );
    assert.strictEqual(
      (await request(app).get("/api/admin/users").set(token("fan1", "fan")))
        .status,
      403,
    );
    assert.strictEqual(
      (await request(app).get("/api/admin/users").set(token("fan1", "admin")))
        .status,
      403,
    ); // forged "admin" in the token
    assert.strictEqual(
      (await request(app).get("/api/admin/users").set(token("owner", "fan")))
        .status,
      200,
    ); // the database says admin
    assert.strictEqual(
      (await request(app).get("/api/admin/users").set(token("ghost", "admin")))
        .status,
      401,
    ); // no such user
    const gone = await request(app)
      .get("/api/admin/users")
      .set(token("fan2", "fan"));
    assert.deepStrictEqual([gone.status, gone.body.code], [403, "suspended"]);
    // promote, then the new admin can use the panel straight away (cache cleared by the change)
    assert.strictEqual(
      (await request(app).get("/api/admin/users").set(token("fan1", "fan")))
        .status,
      403,
    );
    assert.strictEqual(
      (
        await request(app)
          .post("/api/admin/users/fan1/role")
          .set(token("owner", "admin"))
          .send({ role: "admin" })
      ).status,
      200,
    );
    assert.strictEqual(
      (await request(app).get("/api/admin/users").set(token("fan1", "fan")))
        .status,
      200,
    );
    // suspend a fan: their very next request fails
    assert.strictEqual(
      (
        await request(app)
          .post("/api/admin/users/fan1/role")
          .set(token("owner", "admin"))
          .send({ role: "fan" })
      ).status,
      200,
    );
    assert.strictEqual(
      (
        await request(app)
          .post("/api/admin/users/fan1/suspend")
          .set(token("owner", "admin"))
          .send({ suspended: true })
      ).status,
      200,
    );
    assert.strictEqual(
      (await request(app).get("/api/me").set(token("fan1", "fan"))).body.code,
      "suspended",
    );
    assert.strictEqual(
      (
        await request(app)
          .post("/api/admin/users/fan1/suspend")
          .set(token("owner", "admin"))
          .send({ suspended: "x" })
      ).status,
      400,
    );
  } finally {
    useUserLoader(null);
  }
});

test("sign-up ignores any role the client sends, and a suspended user cannot log in", async () => {
  const saved = { findByEmail: authRepo.findByEmail, create: authRepo.create };
  let created;
  try {
    authRepo.findByEmail = async () => null;
    authRepo.create = async (data) => {
      created = data;
      return { _id: "new1", ...data };
    };
    await authService.signup({
      email: "New@X.com",
      password: "12345678",
      name: "N",
      role: "admin",
      adminInviteCode: "anything",
    });
    assert.strictEqual(created.role, "fan");
    const passwordHash = await bcrypt.hash("12345678", 4);
    authRepo.findByEmail = async () => ({
      _id: "u1",
      name: "S",
      email: "s@x.com",
      role: "fan",
      passwordHash,
      suspended: true,
    });
    await assert.rejects(
      authService.login({ email: "s@x.com", password: "12345678" }),
      (e) => e.status === 403,
    );
    await assert.rejects(
      authService.login({ email: "s@x.com", password: "wrong-password" }),
      (e) => e.status === 401,
    ); // wrong password is still 401
  } finally {
    Object.assign(authRepo, saved);
  }
});

test("seed script: creates the owner once, upgrades an existing account, refuses a second owner", async () => {
  const rows = [];
  const repo = {
    findOwner: async () => rows.find((r) => r.isOwner) || null,
    findByEmail: async (e) => rows.find((r) => r.email === e) || null,
    create: async (d) => {
      rows.push({ _id: `id${rows.length}`, ...d });
    },
    makeOwner: async (id) => {
      Object.assign(
        rows.find((r) => r._id === id),
        { role: "admin", isOwner: true },
      );
    },
  };
  const hash = async (p) => `hash:${p}`;
  assert.deepStrictEqual(
    await seedOwner(
      { email: "Boss@X.com", password: "longpassword" },
      { repo, hash },
    ),
    { created: true, email: "boss@x.com" },
  );
  assert.strictEqual(rows[0].passwordHash, "hash:longpassword");
  assert.strictEqual(
    (await seedOwner({ email: "boss@x.com" }, { repo, hash })).created,
    false,
  ); // run again: harmless
  await assert.rejects(
    seedOwner(
      { email: "other@x.com", password: "longpassword" },
      { repo, hash },
    ),
    /already exists/,
  );
  const empty = {
    ...repo,
    findOwner: async () => null,
    findByEmail: async () => null,
  };
  await assert.rejects(
    seedOwner({ email: "a@x.com", password: "short" }, { repo: empty, hash }),
    /ADMIN_PASSWORD/,
  );
  await assert.rejects(
    seedOwner(
      { email: "not-an-email", password: "longpassword" },
      { repo: empty, hash },
    ),
    /ADMIN_EMAIL/,
  );
});
