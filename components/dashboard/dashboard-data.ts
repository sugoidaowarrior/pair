export type LinePoint = {
  name: string;
  values: number[];
  color: string;
  area?: boolean;
};

export type Tranche = {
  roman: string;
  pct: number;
  fill: number;
  state: string;
};

export type Position = {
  pair: string;
  invested: string;
  value: string;
  pl: string;
  up: boolean;
  status: string;
  spark: number[];
};

export type Vote = {
  name: string;
  detail: string;
  pct: number;
  voters: number;
  of: number;
  quorum: number;
  closes: string;
};

export type FounderViewData = typeof founderView;
export type InvestorViewData = typeof investorView;

function seeded(seed: number) {
  return function next() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

function flat(count: number, value = 0) {
  return Array.from({ length: count }, () => value);
}

function labels(count: number) {
  return Array.from({ length: count }, (_, index) => `D${index + 1}`);
}

const capital = flat(21);
const pairNhr = flat(30, 100);
const pairStock = flat(30, 100);
const portfolio = flat(30);

export const founderView = {
  name: "NearHr",
  day: 1,
  of: 14,
  committed: 0,
  target: 800,
  progress: 0,
  stats: [
    {
      label: "Investors",
      value: 0,
      prefix: "",
      suffix: "",
      decimals: 0,
      delta: "Open",
      deltaMuted: true,
      spark: flat(16, 1),
      sparkColor: "var(--muted)"
    },
    {
      label: "Days left",
      value: 14,
      prefix: "",
      suffix: "",
      decimals: 0,
      delta: "Live",
      deltaMuted: false,
      spark: flat(16, 1),
      sparkColor: "var(--terra)"
    },
    {
      label: "Target",
      value: 800,
      prefix: "",
      suffix: " USDC",
      decimals: 0,
      delta: "Base Sepolia",
      deltaMuted: true,
      spark: flat(16, 1),
      sparkColor: "var(--s3)"
    },
    {
      label: "Proof score",
      value: 0,
      prefix: "",
      suffix: "",
      decimals: 0,
      delta: "Live",
      deltaMuted: false,
      spark: flat(16, 1),
      sparkColor: "var(--terra)"
    }
  ],
  capital: {
    values: capital,
    labels: labels(capital.length)
  },
  proof: {
    score: 0,
    status: "Reviewing",
    checks: [
      { id: "x-account", label: "Founder X", result: "Reading", tone: "pending" },
      { id: "x-age", label: "Account age", result: "Reading", tone: "pending" },
      { id: "x-audience", label: "Audience", result: "Reading", tone: "pending" },
      { id: "x-project", label: "Project posts", result: "Reading", tone: "pending" },
      { id: "x-fraud", label: "Fraud flags", result: "Reading", tone: "pending" },
      { id: "ethos", label: "Ethos", result: "Reading", tone: "pending" },
      { id: "identity", label: "Identity", result: "Reading", tone: "pending" },
      { id: "build", label: "Live build", result: "Reading", tone: "pending" },
      { id: "evidence", label: "Evidence page", result: "Reading", tone: "pending" },
      { id: "wallet", label: "Founder wallet", result: "Reading", tone: "pending" }
    ]
  },
  tranches: [
    { roman: "I", pct: 25, fill: 0, state: "Proof gate" },
    { roman: "II", pct: 25, fill: 0, state: "Proof gate" },
    { roman: "III", pct: 25, fill: 0, state: "Proof gate" },
    { roman: "IV", pct: 25, fill: 0, state: "Proof gate" }
  ] satisfies Tranche[],
  pair: {
    series: [
      {
        name: "NearHr",
        values: pairNhr,
        color: "var(--terra)",
        area: true
      },
      {
        name: "USDC",
        values: pairStock,
        color: "var(--ink)"
      }
    ] satisfies LinePoint[],
    labels: labels(30)
  },
  mix: [{ name: "NearHr", value: 100, color: "var(--terra)" }],
  feed: [
    { text: "NearHr token is live on Base Sepolia", time: "now" },
    { text: "Proof agent read the founder X and Ethos profile", time: "1m" },
    { text: "Signal agent opened the trend field", time: "3m" },
    { text: "The NearHr room is open to backers", time: "6m" },
    { text: "The raise is waiting for the first commitment", time: "9m" }
  ],
  vote: {
    name: "Tranche I vote",
    detail: "After the raise closes",
    pct: 0,
    voters: 0,
    of: 0,
    quorum: 50,
    closes: "After close"
  }
};

export const investorView = {
  activeRooms: 1,
  portfolio: {
    value: 0,
    delta: "No position",
    chart: portfolio,
    labels: labels(portfolio.length)
  },
  allocation: [{ name: "NearHr / USDC", value: 1, color: "var(--terra)" }],
  positions: [
    {
      pair: "NearHr / USDC",
      invested: "$0",
      value: "$0",
      pl: "Open",
      up: false,
      status: "Raising",
      spark: flat(14, 1)
    }
  ] satisfies Position[],
  votes: [] as Vote[]
};

export function money(value: number): string {
  if (value >= 1_000_000) {
    const million = value / 1_000_000;
    return `$${million.toFixed(million >= 10 ? 0 : 1)}m`;
  }
  if (value >= 1_000) {
    const thousand = value / 1_000;
    return `$${thousand.toFixed(thousand >= 100 ? 0 : 1)}k`;
  }
  return `$${value.toFixed(0)}`;
}

export function decimal(value: number): string {
  return value.toFixed(1);
}

export const allRanges = [
  { key: "7", label: "7D" },
  { key: "14", label: "14D" },
  { key: "all", label: "All" }
] as const;

export type RangeKey = (typeof allRanges)[number]["key"];

export function sliceSeries<T>(values: T[], range: RangeKey): T[] {
  if (range === "7") return values.slice(-7);
  if (range === "14") return values.slice(-14);
  return values;
}
