export function displayName(name: string): string {
  return name
    .replace(/[\u002d\u2013\u2014]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
