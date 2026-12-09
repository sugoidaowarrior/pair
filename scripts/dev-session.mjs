import { SignJWT } from "jose";

if (process.env.VERCEL === "1" || process.env.PAIR_ALLOW_DEV_SESSION !== "1") {
  console.error("A development session is disabled. Set PAIR_ALLOW_DEV_SESSION=1 locally only.");
  process.exit(1);
}

const secret = process.env.PAIR_DEV_SESSION_SECRET;
if (!secret) {
  console.error("PAIR_DEV_SESSION_SECRET is not set. Add a separate local only value to .env.local.");
  process.exit(1);
}

const sessionVersion = process.env.PAIR_SESSION_VERSION?.trim() || "1";

const user = {
  sub: "google:dev",
  name: "Dev User",
  email: "dev@pair.local",
  picture: null,
  provider: "google",
  username: null
};

const token = await new SignJWT({
  name: user.name,
  email: user.email,
  picture: user.picture,
  provider: user.provider,
  username: user.username,
  role: "both",
  xHandle: null,
  xVerifiedAt: null,
  dev: true,
  sv: sessionVersion
})
  .setProtectedHeader({ alg: "HS256" })
  .setSubject(user.sub)
  .setIssuer("pair")
  .setAudience("pair-web")
  .setIssuedAt()
  .setExpirationTime("12h")
  .sign(new TextEncoder().encode(secret));

console.log(token);
