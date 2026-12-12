export const LIVE_PROJECT = {
  name: "NearHr",
  symbol: "NHR",
  token: "0x33123D13A4Ee156c3a3346F40727Ca733eaA0B8B",
  raise: "0x235b5B842A944527376eF57206bf11FF2C039efe",
  stock: "NVDAc",
  founder: "Obadaini Philip",
  founderX: "SugoiDaowarrior",
  buildHref: "/builds/nearhr",
  roomHref: "/room?token=0x33123D13A4Ee156c3a3346F40727Ca733eaA0B8B",
  tokenHref: "/token/0x33123D13A4Ee156c3a3346F40727Ca733eaA0B8B",
  raiseHref: "/raise/0x235b5B842A944527376eF57206bf11FF2C039efe",
  ethosHref: "https://app.ethos.network/profile/x/SugoiDaowarrior"
} as const;

/// Prior factory raises remain readable. The app factory is the new cash capped suite.
export const LEGACY_RAISES: Record<string, string> = {
  "0x4609eb313eb340ca9b0af06a8eef83c5ab1f1101": "0x3f437368fecb4c57dd970a3f9c8b1b5bcfe6b46b",
  "0x9d91281b34d7afc83d52b7d46cefe732afa4a584": "0x683af637178fd7dc15d00e39ecb682d59322a202",
  "0xcf7b7ce0b2f4a71e11f3de9856401baa3fd71e47": "0x269ab61dcc2b58a70944b56563f9efca401f4019",
  "0x30c61cc0f82f94a8e9847469c926cb2f9292d406": "0x8b0ad0d35e5a722e4b5a5305c22711ec3b96f490"
};

export function legacyRaiseForToken(token: string): string | null {
  return LEGACY_RAISES[token.toLowerCase()] ?? null;
}

export function liveProjectName(name: string) {
  const clean = name.trim();
  if (clean.toUpperCase() === "NEARHR") return "NearHr";
  return clean;
}
