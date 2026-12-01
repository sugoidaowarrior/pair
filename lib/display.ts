export function displayName(name: string): string {
  return name
    .replace(/[\u002d\u00ad\u2010\u2011\u2012\u2013\u2014\u2015\u2212\ufe58\ufe63\uff0d]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
