import { SignJWT } from "jose";

const secret = process.env.AUTH_SECRET;
if (!secret) {
  console.error("AUTH_SECRET is not set. Run with --env-file=.env.local or export AUTH_SECRET.");
  process.exit(1);
}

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
  username: user.username
})
  .setProtectedHeader({ alg: "HS256" })
  .setSubject(user.sub)
  .setIssuer("pair")
  .setAudience("pair-web")
  .setIssuedAt()
  .setExpirationTime("7d")
  .sign(new TextEncoder().encode(secret));

console.log(token);
