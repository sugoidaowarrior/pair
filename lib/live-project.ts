export const LIVE_PROJECT = {
  name: "NearHr",
  symbol: "NHR",
  token: "0xcF7B7ce0B2f4a71e11f3dE9856401BAa3fd71e47",
  raise: "0x269ab61dCC2B58a70944B56563F9EfcA401f4019",
  stock: "NVDAc",
  founder: "Obadaini Philip",
  founderX: "SugoiDaowarrior",
  buildHref: "/builds/nearhr",
  roomHref: "/room?token=0xcF7B7ce0B2f4a71e11f3dE9856401BAa3fd71e47",
  tokenHref: "/token/0xcF7B7ce0B2f4a71e11f3dE9856401BAa3fd71e47",
  raiseHref: "/raise/0x269ab61dCC2B58a70944B56563F9EfcA401f4019",
  ethosHref: "https://app.ethos.network/profile/x/SugoiDaowarrior"
} as const;

export function liveProjectName(name: string) {
  const clean = name.trim();
  if (clean.toUpperCase() === "NEARHR") return "NearHr";
  return clean;
}
