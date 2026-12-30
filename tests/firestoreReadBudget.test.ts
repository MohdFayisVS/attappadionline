import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { once } from "node:events";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { build } from "esbuild";

test("real HTTP routes don't fan out, view counts update one existing record and failures aren't cached", async () => {
  const dir = await mkdtemp(join(process.cwd(), ".read-budget-test-"));
  const entry = join(dir, "app.mjs");
  const fixture = {
    calls: [] as unknown[][],
    failReads: false,
    missing: false,
    story: { titleEn: "Test story", publishedAt: new Date().toISOString(), views: 2, image: "data:image/jpeg;base64,/9j/" }
  };
  const env = { VERCEL: process.env.VERCEL, FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID, ADMIN_UIDS: process.env.ADMIN_UIDS };
  Object.assign(process.env, { VERCEL: "1", FIREBASE_PROJECT_ID: "test-project", ADMIN_UIDS: "owner" });
  Object.assign(globalThis, { readBudgetFixture: fixture });
  try {
    await build({
      entryPoints: ["api/index.ts"], outfile: entry, bundle: true, platform: "node", format: "esm", packages: "external",
      plugins: [{ name: "firestore-fixture", setup(builder) {
        builder.onResolve({ filter: /^\.\/serverFirestore\.js$/ }, () => ({ path: "stub", namespace: "firestore-fixture" }));
        builder.onLoad({ filter: /^stub$/, namespace: "firestore-fixture" }, () => ({ contents: `
          const t = globalThis.readBudgetFixture;
          export const increment = n => ["increment", n];
          export function getServerFirestore() {
            t.calls.push(["initialize"]);
            return { collection(name) {
              const makeQuery = clauses => ({
                where(...args) { return makeQuery([...clauses, ["where", ...args]]); },
                orderBy(...args) { return makeQuery([...clauses, ["orderBy", ...args]]); },
                limit(...args) { return makeQuery([...clauses, ["limit", ...args]]); },
                async get() {
                  t.calls.push(["query", name, ...clauses]);
                  if (t.failReads) throw new Error("quota exhausted");
                  return { docs: [{ id: "news_example", data: () => t.story }] };
                }
              });
              return { ...makeQuery([]), doc(id) { return { async update(fields) {
                t.calls.push(["update", name, id, fields]);
                if (t.missing) throw Object.assign(new Error("missing"), { code: 5 });
              } }; } };
            } };
          }` }));
      } }]
    });
    const { default: app } = await import(pathToFileURL(entry).href);
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      const address = server.address();
      assert.ok(address && typeof address === "object");
      const base = `http://127.0.0.1:${address.port}`;
      const get = (path: string, options?: RequestInit) => fetch(base + path, options);
      assert.deepEqual(fixture.calls, []);
      assert.equal((await get("/api/admin/session")).status, 401);
      assert.equal((await get("/api/admin/news")).status, 401);
      assert.deepEqual(fixture.calls, []);
      const today = await get("/api/news/today");
      assert.equal(today.status, 200);
      assert.match(today.headers.get("cache-control") ?? "", /public.*s-maxage=/);
      const todayItem = (await today.json())[0];
      assert.equal(todayItem.id, "news_example");
      assert.equal(todayItem.image, "/news/image/news_example");
      assert.deepEqual(fixture.calls.slice(0, 1), [["initialize"]]);
      assert.deepEqual(fixture.calls[1]?.slice(0, 2), ["query", "news"]);
      assert.deepEqual((fixture.calls[1]?.[2] as unknown[]).slice(0, 3), ["where", "publishedAt", ">="]);
      assert.deepEqual((fixture.calls[1]?.[3] as unknown[]).slice(0, 3), ["where", "publishedAt", "<"]);
      const recent = await get("/api/news/recent");
      assert.equal(recent.status, 200);
      assert.deepEqual(fixture.calls[2], ["query", "news", ["orderBy", "publishedAt", "desc"], ["limit", 10]]);
      assert.equal((await recent.json())[0].image, "/news/image/news_example");
      fixture.story = { ...fixture.story, publishedAt: "2026-12-09T10:00:00Z" };
      const older = await get("/api/news/older");
      assert.equal(older.status, 200);
      assert.match(older.headers.get("cache-control") ?? "", /public.*s-maxage=/);
      assert.deepEqual(fixture.calls[3]?.slice(0, 2), ["query", "news"]);
      assert.deepEqual((fixture.calls[3]?.[2] as unknown[]).slice(0, 3), ["where", "publishedAt", "<"]);
      assert.deepEqual((fixture.calls[3]?.[2] as unknown[])[3], (fixture.calls[1]?.[2] as unknown[])[3]);
      assert.deepEqual(fixture.calls[3]?.slice(3), [["orderBy", "publishedAt", "desc"], ["limit", 10]]);
      const olderItem = (await older.json())[0];
      assert.equal(olderItem.image, "/news/image/news_example");
      assert.equal(olderItem.publishedAt, fixture.story.publishedAt);
      const archive = await get("/api/news");
      assert.equal(archive.status, 200);
      assert.deepEqual(fixture.calls[4], ["query", "news"]);
      assert.equal((await archive.json())[0].image, "/news/image/news_example");
      assert.equal(fixture.story.image, "data:image/jpeg;base64,/9j/");
      fixture.story = { ...fixture.story, publishedAt: "2026-12-10T08:30:00Z" };
      const breaking = await get("/api/news/breaking");
      assert.equal(breaking.status, 200);
      assert.match(breaking.headers.get("cache-control") ?? "", /public.*s-maxage=/);
      assert.deepEqual(await breaking.json(), [{ id: "news_example", titleEn: "Test story" }]);
      assert.deepEqual(fixture.calls[5], ["query", "news", ["where", "category", "==", "breaking"], ["limit", 12]]);
      const featured = await get("/api/news/featured");
      assert.equal(featured.status, 200);
      assert.match(featured.headers.get("cache-control") ?? "", /public.*s-maxage=/);
      assert.equal((await featured.json())[0].image, "/news/image/news_example");
      assert.deepEqual(fixture.calls[6], ["query", "news", ["where", "isSlide", "==", true]]);
      const view = () => get("/api/news/news_example/view", { method: "POST" });
      assert.equal((await view()).status, 200);
      assert.deepEqual(fixture.calls.slice(7), [["update", "news", "news_example", { views: ["increment", 1] }]]);
      fixture.missing = true;
      assert.equal((await view()).status, 404);
      fixture.failReads = true;
      const outage = await get("/api/news/today");
      assert.equal(outage.status, 503);
      assert.match(outage.headers.get("cache-control") ?? "", /no-store/);
      assert.equal(Array.isArray(await outage.json()), false);
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  } finally {
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    Reflect.deleteProperty(globalThis, "readBudgetFixture");
    await rm(dir, { recursive: true, force: true });
  }
});
