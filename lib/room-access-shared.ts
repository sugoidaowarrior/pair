export const ROOM_ACCESS_COOKIE = "pair_room_access";
export const ROOM_ACCESS_MAX_AGE = 60 * 60 * 12;

export function roomAccessMessage(token: string, sub: string, address: string, issuedAt: string) {
  return [
    "PAIR room access",
    `room:${token.toLowerCase()}`,
    `member:${sub}`,
    `wallet:${address.toLowerCase()}`,
    `issued:${issuedAt}`
  ].join("\n");
}
