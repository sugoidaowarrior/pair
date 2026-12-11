export const LIVE_PROJECT = {
  name: "NearHr",
  symbol: "NHR",
  token: "0x9D91281b34d7afC83D52B7D46CefE732AFa4a584",
  raise: "0x683Af637178fd7Dc15d00E39eCb682D59322a202",
  stock: "NVDAc",
  founder: "Obadaini Philip",
  founderX: "SugoiDaowarrior",
  buildHref: "/builds/nearhr",
  roomHref: "/room?token=0x9D91281b34d7afC83D52B7D46CefE732AFa4a584",
  tokenHref: "/token/0x9D91281b34d7afC83D52B7D46CefE732AFa4a584",
  raiseHref: "/raise/0x683Af637178fd7Dc15d00E39eCb682D59322a202",
  ethosHref: "https://app.ethos.network/profile/x/SugoiDaowarrior"
} as const;

/// The first live NearHr raise and the PGC gas check raise remain readable after the factory switch.
export const LEGACY_RAISES: Record<string, string> = {
  "0xcf7b7ce0b2f4a71e11f3de9856401baa3fd71e47": "0x269ab61dCC2B58a70944B56563F9EfcA401f4019",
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
