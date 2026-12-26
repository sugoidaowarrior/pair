import assert from "node:assert/strict";
import test from "node:test";
import { SignJWT } from "jose";
import { createPublicClient, http } from "viem";
import { baseSepolia } from "viem/chains";

const BASE = process.env.SMOKE_BASE_URL || "http://localhost:3002";
const SECRET = process.env.AUTH_SECRET;
const SECRET_BYTES = SECRET ? new TextEncoder().encode(SECRET) : null;

if (!SECRET_BYTES) {
  throw new Error("AUTH_SECRET is required. Run with node --env-file=.env.local --test tests/app.test.mjs");
}

async function makeSession(role = "both", name = "Test Member", sub = "google:smoke-test") {
  return new SignJWT({
    name,
    email: "test@pair.local",
    picture: null,
    provider: "google",
    role,
    xHandle: null,
    xVerifiedAt: null,
    sv: process.env.PAIR_SESSION_VERSION?.trim() || "1"
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuer("pair")
    .setAudience("pair-web")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(SECRET_BYTES);
}

async function makeRoomAccess(sub, token, address = "0x6B65883Abb27f3f621449Cc0Cd302A864C443a00") {
  return new SignJWT({
    token: token.toLowerCase(),
    address: address.toLowerCase(),
    sv: process.env.PAIR_SESSION_VERSION?.trim() || "1"
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuer("pair")
    .setAudience("pair-room")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(SECRET_BYTES);
}

function cookieHeader(token, access) {
  return `pair_session=${token}${access ? `; pair_room_access=${access}` : ""}`;
}

async function get(path, token, access) {
  return fetch(`${BASE}${path}`, {
    redirect: "manual",
    headers: token ? { cookie: cookieHeader(token, access) } : undefined
  });
}

async function body(response) {
  return response.text();
}

function visible(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-zA-Z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

test("public routes and NearHr positioning", { timeout: 60_000 }, async () => {
  const home = await get("/");
  assert.equal(home.status, 200);
  const homeHtml = await body(home);
  assert.match(homeHtml, /href="\/docs"/);
  assert.match(homeHtml, /href="\/builds\/nearhr"/);
  assert.doesNotMatch(homeHtml, /href="\/builds\/helio"/);
  assert.match(homeHtml, /1<\/b><span>Live build/);
  assert.match(homeHtml, /View the build/);
  assert.match(home.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);

  const builds = await get("/builds");
  assert.equal(builds.status, 200);
  const buildsHtml = await body(builds);
  assert.match(buildsHtml, /NearHr/);
  assert.doesNotMatch(buildsHtml, /Helio/);

  const project = await get("/builds/nearhr");
  assert.equal(project.status, 200);
  const projectHtml = await body(project);
  const projectText = visible(projectHtml);
  assert.match(projectText, /NearHr/);
  assert.match(projectText, /Open the founder Ethos score/);
  assert.match(projectText, /Proof report/);
  assert.match(projectText, /Signal report/);
  assert.match(projectText, /Capital unlocks on evidence/);
  assert.match(projectText, /back NearHr with USDC/i);
  assert.doesNotMatch(projectText, /Commit test USDC/);
  assert.doesNotMatch(projectText, /Helio/);

  const legacy = await get("/builds/helio");
  assert.equal(legacy.status, 307);
  assert.match(legacy.headers.get("location") ?? "", /\/builds\/nearhr$/);

  const research = await get("/agents/research");
  assert.equal(research.status, 200);
  const researchHtml = await body(research);
  const researchText = visible(researchHtml);
  assert.match(researchText, /How the proof is built/);
  assert.match(researchText, /The proof checks, one by one/);
  assert.match(researchText, /What the agents read/);

  const signin = await get("/signin");
  assert.equal(signin.status, 200);
  const signinHtml = await body(signin);
  assert.match(signinHtml, /Your name/);
  assert.match(signinHtml, /How the room will see you/);
  const signinText = visible(signinHtml);
  assert.match(signinText, /US trading restriction/);
  assert.match(signinText, /outside the United States/);
  assert.match(signinHtml, /jurisdiction-warning/);

  const legal = await get("/legal");
  assert.equal(legal.status, 200);

  const docs = await get("/docs");
  assert.equal(docs.status, 200);
  const docsText = visible(await body(docs));
  assert.match(docsText, /The whole loop/);
  assert.match(docsText, /V1 vs V2/);
  assert.match(docsText, /MetaDAO locks 100 percent of raised USDC/);
  assert.match(docsText, /ERC 3643/);
  assert.match(docsText, /Base Sepolia/);
  assert.match(docsText, /Research by Obadaini Philip/);
  assert.match(docsText, /The room is wired to the money/);
  assert.doesNotMatch(docsText, /Helio/);
});

test("protected routes require a session and open with one", { timeout: 60_000 }, async () => {
  for (const path of ["/dashboard", "/investor", "/room", "/token/new", "/wallet"]) {
    const response = await get(path);
    assert.equal(response.status, 307, `${path} should redirect without a session`);
    assert.match(response.headers.get("location") ?? "", /^\/signin/);
  }

  const token = await makeSession("both", "Chosen Mildred");
  const dashboard = await get("/dashboard", token);
  assert.equal(dashboard.status, 200);
  const dashboardHtml = await body(dashboard);
  assert.match(dashboardHtml, /Chosen Mildred/);
  assert.match(dashboardHtml, /NearHr/);
  assert.doesNotMatch(dashboardHtml, /Helio/);

  const investor = await get("/investor", token);
  assert.equal(investor.status, 200);
  assert.match(await body(investor), /NearHr/);

  const room = await get("/room?token=0xcF7B7ce0B2f4a71e11f3dE9856401BAa3fd71e47", token);
  assert.equal(room.status, 200);
  const roomHtml = await body(room);
  const roomText = visible(roomHtml);
  assert.match(roomText, /position required|people who backed/);
  assert.doesNotMatch(roomText, /Helio/);

  const roomToken = "0xcF7B7ce0B2f4a71e11f3dE9856401BAa3fd71e47";
  const roomAccess = await makeRoomAccess("google:smoke-test", roomToken);
  const openedRoom = await get("/room?token=" + roomToken, token, roomAccess);
  assert.equal(openedRoom.status, 200);
  const openedText = visible(await body(openedRoom));
  assert.match(openedText, /NearHr \/ Investor room/);
  assert.doesNotMatch(openedText, /Helio/);

  const studio = await get("/token/new", token);
  assert.equal(studio.status, 200);
  const studioHtml = await body(studio);
  const studioText = visible(studioHtml);
  assert.match(studioText, /Token studio|Launch a token/);
  assert.doesNotMatch(studioText, /Helio/);

  const raise = await get("/raise/0x269ab61dCC2B58a70944B56563F9EfcA401f4019", token);
  assert.equal(raise.status, 200);
  const raiseText = visible(await body(raise));
  assert.match(raiseText, /Live raise|Reading the raise/);
  assert.doesNotMatch(raiseText, /Helio/);

  const voteRoom = await get("/room", token);
  assert.equal(voteRoom.status, 200);
  assert.match(visible(await body(voteRoom)), /NearHr/);
});

test("live agents expose NearHr, proof checks, Ethos, and SSE", { timeout: 90_000 }, async () => {
  const state = await get("/api/agents/state");
  assert.equal(state.status, 200);
  const snapshot = await state.json();
  assert.equal(snapshot.project, "NearHr");
  assert.equal(snapshot.handle, "SugoiDaowarrior");
  assert.equal(snapshot.online, true);
  assert.equal(snapshot.proof.checks.length, 10);
  assert.equal(snapshot.signal.checks.length, 4);
  assert.equal(snapshot.raise.target, "800");
  assert.equal(snapshot.raise.address.toLowerCase(), "0x12c0efaa0978831253c29af9c9f1057307160352");
  assert.equal(snapshot.site.url, "https://pair-gilt.vercel.app/builds/nearhr");
  assert.match(snapshot.proof.ethos.profileUrl, /app\.ethos\.network\/profile\/x\/SugoiDaowarrior/);

  const stream = await fetch(`${BASE}/api/agents/stream`, { headers: { accept: "text/event-stream" } });
  assert.equal(stream.status, 200);
  assert.match(stream.headers.get("content-type") ?? "", /text\/event-stream/);
  const reader = stream.body.getReader();
  const first = await reader.read();
  const text = new TextDecoder().decode(first.value);
  assert.match(text, /^data:/);
  await reader.cancel();
});

test("X binding API enforces founder role and returns a challenge", { timeout: 60_000 }, async () => {
  const anonymous = await fetch(`${BASE}/api/x/challenge`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ handle: "SugoiDaowarrior" })
  });
  assert.equal(anonymous.status, 401);

  const investorToken = await makeSession("investor", "Investor Test");
  const investor = await fetch(`${BASE}/api/x/challenge`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: cookieHeader(investorToken) },
    body: JSON.stringify({ handle: "SugoiDaowarrior" })
  });
  assert.equal(investor.status, 403);

  const founderToken = await makeSession("founder", "Founder Test");
  const founder = await fetch(`${BASE}/api/x/challenge`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: cookieHeader(founderToken) },
    body: JSON.stringify({ handle: "SugoiDaowarrior" })
  });
  assert.equal(founder.status, 200);
  const challenge = await founder.json();
  assert.equal(challenge.ok, true);
  assert.match(challenge.code, /^PAIR[0-9A-F]{6}$/);
  assert.match(challenge.text, /Verifying my PAIR founder X @SugoiDaowarrior/);
});

test("OAuth start carries the chosen display name", { timeout: 60_000 }, async () => {
  const response = await fetch(
    `${BASE}/api/auth/google/start?role=founder&next=%2Fdashboard&name=Ada%20Okafor`,
    { redirect: "manual" }
  );
  assert.equal(response.status, 307);
  assert.match(response.headers.get("location") ?? "", /^https:\/\/accounts\.google\.com\//);
  const setCookie = response.headers.getSetCookie?.() ?? [];
  const raw = setCookie.join("\n");
  assert.match(raw, /pair_google_name=/);
  const match = raw.match(/pair_google_name=([^;]+)/);
  assert.ok(match);
  assert.equal(decodeURIComponent(match[1]), "Ada Okafor");
  assert.match(raw, /pair_google_role=founder/);

  const dashed = await fetch(
    `${BASE}/api/auth/google/start?role=founder&next=%2Fdashboard&name=Ada%20-%20Okafor`,
    { redirect: "manual" }
  );
  const dashedRaw = (dashed.headers.getSetCookie?.() ?? []).join("\n");
  const dashedMatch = dashedRaw.match(/pair_google_name=([^;]+)/);
  assert.ok(dashedMatch);
  assert.equal(decodeURIComponent(dashedMatch[1]), "Ada Okafor");
});

test("the investor dossier explains every gate and source", { timeout: 90_000 }, async () => {
  const response = await get("/api/agents/report");
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.ok, true);
  const report = payload.report;
  assert.equal(report.project, "NearHr");
  assert.equal(report.checks.length, 10);
  assert.equal(report.sourceLedger.length, 7);
  assert.ok(report.verdict.length > 0);
  assert.ok(report.verdictDetail.length > 0);
  assert.ok(report.investorRead.length > 0);
  assert.ok(Array.isArray(report.nextActions));
  for (const check of report.checks) {
    assert.ok(check.source);
    assert.ok(check.threshold);
    assert.ok(check.why);
    assert.ok(check.detail);
    assert.ok(check.weight);
    assert.ok(check.action);
  }
  const xProject = report.checks.find((check) => check.id === "x-project");
  assert.ok(xProject);
  assert.match(xProject.result, /recent|Unknown/);
  assert.equal(report.checks.find((check) => check.id === "build").tone, "pass");
  assert.ok(report.sourceLedger.find((source) => source.label === "Ethos").url.includes("app.ethos.network"));
});

test("the agent refresh is not a public endpoint", { timeout: 90_000 }, async () => {
  const anonymous = await fetch(`${BASE}/api/agents/tick`, { method: "POST" });
  assert.equal(anonymous.status, 401);
  const token = await makeSession("both", "Agent Tester");
  const signed = await fetch(`${BASE}/api/agents/tick`, {
    method: "POST",
    headers: { cookie: cookieHeader(token) }
  });
  assert.equal(signed.status, 200);
  const payload = await signed.json();
  assert.equal(payload.ok, true);
  assert.equal(typeof payload.proof, "number");
});

test("a room post is shared between two signed in users", { timeout: 90_000 }, async () => {
  const room = "0xcF7B7ce0B2f4a71e11f3dE9856401BAa3fd71e47";
  const alice = await makeSession("both", "Room Alice", "google:room-alice");
  const bob = await makeSession("both", "Room Bob", "google:room-bob");
  const aliceAccess = await makeRoomAccess("google:room-alice", room);
  const bobAccess = await makeRoomAccess("google:room-bob", room);
  const blocked = await fetch(`${BASE}/api/rooms/${room}/posts`, {
    headers: { cookie: cookieHeader(alice) }
  });
  assert.equal(blocked.status, 403);
  const blockedRead = await fetch(`${BASE}/api/rooms/${room}/posts`, {
    headers: { cookie: cookieHeader(bob) }
  });
  assert.equal(blockedRead.status, 403);
  const text = `hello from the shared room ${Date.now()}`;
  const written = await fetch(`${BASE}/api/rooms/${room}/posts`, {
    method: "POST",
    headers: { cookie: cookieHeader(alice, aliceAccess), "content-type": "application/json" },
    body: JSON.stringify({ text, evidence: "https://pair-gilt.vercel.app/research/PAIR_Research_Monograph.pdf" })
  });
  assert.equal(written.status, 201);
  const created = await written.json();
  assert.equal(created.ok, true);
  assert.equal(created.post.text, text);
  assert.equal(created.post.name, "Room Alice");
  const read = await fetch(`${BASE}/api/rooms/${room}/posts`, {
    headers: { cookie: cookieHeader(bob, bobAccess) }
  });
  assert.equal(read.status, 200);
  const payload = await read.json();
  assert.equal(payload.ok, true);
  assert.ok(payload.posts.some((post) => post.text === text && post.name === "Room Alice"));

  const access = await fetch(`${BASE}/api/rooms/${room}/access`, {
    headers: { cookie: cookieHeader(alice, aliceAccess) }
  });
  assert.equal(access.status, 200);
  const accessPayload = await access.json();
  assert.equal(accessPayload.ok, true);
  assert.match(accessPayload.address, /^0x/);
});

test("the deployed launchpad reads back as NearHr with a live raise", { timeout: 60_000 }, async () => {
  const factory = process.env.NEXT_PUBLIC_PAIR_FACTORY;
  if (!factory) {
    test.skip("NEXT_PUBLIC_PAIR_FACTORY is not configured in this environment");
    return;
  }

  const token = "0x09A19a3A48A2A1b79CB38a61b6925Cc6CBaf2BDf";
  const raise = "0x12c0EFAA0978831253c29aF9c9f1057307160352";
  const circleUsdc = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
  const rpc = process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC || undefined;
  const client = createPublicClient({ chain: baseSepolia, transport: http(rpc) });

  const tokenAbi = [
    { type: "function", name: "name", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
    { type: "function", name: "symbol", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
    { type: "function", name: "totalSupply", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
    { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }] }
  ];
  const factoryAbi = [
    {
      type: "function",
      name: "raiseForToken",
      stateMutability: "view",
      inputs: [{ type: "address" }],
      outputs: [{ type: "address" }]
    },
    { type: "function", name: "stockToken", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
    { type: "function", name: "usdc", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] }
  ];
  const raiseAbi = [
    { type: "function", name: "projectToken", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
    { type: "function", name: "hardCap", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
    { type: "function", name: "totalRaised", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
    { type: "function", name: "deadline", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
    { type: "function", name: "state", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
    { type: "function", name: "founder", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
    { type: "function", name: "stockToken", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
    { type: "function", name: "STOCK_POOL_TOKENS", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
    { type: "function", name: "usdc", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] }
  ];

  const [name, symbol, supply] = await Promise.all([
    client.readContract({ address: token, abi: tokenAbi, functionName: "name" }),
    client.readContract({ address: token, abi: tokenAbi, functionName: "symbol" }),
    client.readContract({ address: token, abi: tokenAbi, functionName: "totalSupply" })
  ]);
  assert.equal(name, "NearHr");
  assert.equal(symbol, "NHR");
  assert.equal(supply, 1_000_000n * 10n ** 18n);

  const mapped = await client.readContract({
    address: factory,
    abi: factoryAbi,
    functionName: "raiseForToken",
    args: [token]
  });
  assert.equal(mapped.toLowerCase(), raise.toLowerCase());

  const [factoryStock, raiseStock, stockPoolTokens] = await Promise.all([
    client.readContract({ address: factory, abi: factoryAbi, functionName: "stockToken" }),
    client.readContract({ address: raise, abi: raiseAbi, functionName: "stockToken" }),
    client.readContract({ address: raise, abi: raiseAbi, functionName: "STOCK_POOL_TOKENS" })
  ]);
  assert.notEqual(factoryStock, "0x0000000000000000000000000000000000000000");
  assert.equal(raiseStock.toLowerCase(), factoryStock.toLowerCase());
  assert.equal(stockPoolTokens, 50_000n * 10n ** 18n);
  const [factoryUsdc, raiseUsdc] = await Promise.all([
    client.readContract({ address: factory, abi: factoryAbi, functionName: "usdc" }),
    client.readContract({ address: raise, abi: raiseAbi, functionName: "usdc" })
  ]);
  assert.equal(factoryUsdc.toLowerCase(), circleUsdc.toLowerCase());
  assert.equal(raiseUsdc.toLowerCase(), circleUsdc.toLowerCase());
  const stockBalance = await client.readContract({
    address: factoryStock,
    abi: tokenAbi,
    functionName: "balanceOf",
    args: [raise]
  });
  assert.equal(stockBalance, 50_000n * 10n ** 18n);

  const [projectToken, hardCap, totalRaised, deadline, state, founder] = await Promise.all([
    client.readContract({ address: raise, abi: raiseAbi, functionName: "projectToken" }),
    client.readContract({ address: raise, abi: raiseAbi, functionName: "hardCap" }),
    client.readContract({ address: raise, abi: raiseAbi, functionName: "totalRaised" }),
    client.readContract({ address: raise, abi: raiseAbi, functionName: "deadline" }),
    client.readContract({ address: raise, abi: raiseAbi, functionName: "state" }),
    client.readContract({ address: raise, abi: raiseAbi, functionName: "founder" })
  ]);
  assert.equal(projectToken.toLowerCase(), token.toLowerCase());
  assert.equal(hardCap, 800n * 10n ** 6n);
  assert.ok(totalRaised <= hardCap);
  assert.equal(state, 0);
  assert.equal(founder.toLowerCase(), "0x509f19cd0ca81fa748ad6489a6e0bb4720b11a91");
  assert.ok(deadline > 0n);

  const docsResponse = await fetch(`${BASE}/docs`);
  assert.equal(docsResponse.status, 200);
  const docsHtml = await docsResponse.text();
  assert.match(docsHtml, /Circle native test USDC/);
  assert.match(docsHtml, /faucet\.circle\.com/);
  assert.match(docsHtml, new RegExp(raise, "i"));
});

