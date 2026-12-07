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

function walk(seed: number, count: number, drift: number, volatility: number) {
  const random = seeded(seed);
  let value = 100;
  const values: number[] = [];
  for (let index = 0; index < count; index += 1) {
    value *= 1 + drift + (random() - 0.5) * volatility;
    values.push(Number(value.toFixed(2)));
  }
  return values;
}

function labels(count: number) {
  return Array.from({ length: count }, (_, index) => `D${index + 1}`);
}

function capitalSeries() {
  const random = seeded(7);
  const raw = Array.from(
    { length: 21 },
    (_, index) => 0.55 + Math.pow(index / 20, 1.35) * 2.4 + random() * 0.35
  );
  const total = raw.reduce((sum, value) => sum + value, 0);
  let running = 0;
  const values = raw.map((value) => {
    running += (value / total) * 612400;
    return Math.round(running / 100) * 100;
  });
  values[20] = 612400;
  return values;
}

function rebased(seed: number, count: number, drift: number, volatility: number) {
  const values = walk(seed, count, drift, volatility);
  values[0] = 100;
  return values;
}

const capital = capitalSeries();
const portfolioRaw = walk(5, 30, 0.006, 0.03);
const portfolioScale = 48210 / portfolioRaw[29];
const portfolio = portfolioRaw.map((value) => Math.round(value * portfolioScale));

export const founderView = {
  name: "Helio",
  day: 21,
  of: 30,
  committed: 612400,
  target: 1000000,
  progress: 61.24,
  stats: [
    {
      label: "Investors",
      value: 148,
      prefix: "",
      suffix: "",
      decimals: 0,
      delta: "+12 today",
      deltaMuted: false,
      spark: walk(21, 16, 0.03, 0.1),
      sparkColor: "var(--terra)"
    },
    {
      label: "Token floor",
      value: 0.184,
      prefix: "$",
      suffix: "",
      decimals: 3,
      delta: "+8.2%",
      deltaMuted: false,
      spark: walk(22, 16, 0.02, 0.09),
      sparkColor: "var(--terra)"
    },
    {
      label: "Released",
      value: 183720,
      prefix: "$",
      suffix: "",
      decimals: 0,
      delta: "Tranche I",
      deltaMuted: true,
      spark: [0, 0, 0, 40, 40, 100, 100, 100, 100].map((value) => value + 1),
      sparkColor: "var(--s3)"
    },
    {
      label: "Room messages",
      value: 426,
      prefix: "",
      suffix: "",
      decimals: 0,
      delta: "+31",
      deltaMuted: false,
      spark: walk(24, 16, 0.025, 0.14),
      sparkColor: "var(--s3)"
    }
  ],
  capital: {
    values: capital,
    labels: labels(capital.length)
  },
  proof: {
    score: 87,
    status: "Conditional",
    checks: [
      { id: "founder", label: "Founder identity", result: "Passed", tone: "pass" },
      { id: "build", label: "Build history", result: "14 commits / wk", tone: "pass" },
      { id: "fraud", label: "Fraud signals", result: "0 flags", tone: "pass" },
      { id: "revenue", label: "Revenue evidence", result: "Pending", tone: "pending" }
    ]
  },
  tranches: [
    { roman: "I", pct: 30, fill: 1, state: "Released" },
    { roman: "II", pct: 30, fill: 0.71, state: "Voting 71%" },
    { roman: "III", pct: 20, fill: 0, state: "Locked" },
    { roman: "IV", pct: 20, fill: 0, state: "Locked" }
  ] satisfies Tranche[],
  pair: {
    series: [
      {
        name: "HELIO",
        values: rebased(3, 30, 0.012, 0.07),
        color: "var(--terra)",
        area: true
      },
      {
        name: "NVDAc",
        values: rebased(11, 30, 0.003, 0.025),
        color: "var(--ink)"
      }
    ] satisfies LinePoint[],
    labels: labels(30)
  },
  mix: [
    { name: "Over $10k", value: 38, color: "var(--terra)" },
    { name: "$5k to $10k", value: 27, color: "var(--s3)" },
    { name: "$1k to $5k", value: 24, color: "var(--s4)" },
    { name: "Under $1k", value: 11, color: "var(--ink)" }
  ],
  feed: [
    { text: "0x91…ae committed 5,000 USDC", time: "2m" },
    { text: "0x4c…12 joined the room", time: "9m" },
    { text: "0x3b…f0 voted Approve on Tranche II", time: "21m" },
    { text: "Proof agent rechecked build history", time: "1h" },
    { text: "0xa7…9d committed 1,200 USDC", time: "2h" }
  ],
  vote: {
    name: "Tranche II vote",
    detail: "Prototype shipped",
    pct: 71,
    voters: 118,
    of: 148,
    quorum: 50,
    closes: "Closes 2d 4h"
  }
};

export const investorView = {
  activeRooms: 4,
  portfolio: {
    value: 48210,
    delta: "+7.1%",
    chart: portfolio,
    labels: labels(portfolio.length)
  },
  allocation: [
    { name: "HELIO / NVDAc", value: 15480, color: "var(--terra)" },
    { name: "KILN / AAPLc", value: 13860, color: "var(--s3)" },
    { name: "LUMEN / MSFTc", value: 9750, color: "var(--s4)" },
    { name: "ORBIT / TSLAc", value: 9120, color: "var(--ink)" }
  ],
  positions: [
    {
      pair: "HELIO / NVDAc",
      invested: "$12,000",
      value: "$15,480",
      pl: "+29.0%",
      up: true,
      status: "Tranche II voting",
      spark: walk(31, 14, 0.02, 0.06)
    },
    {
      pair: "ORBIT / TSLAc",
      invested: "$8,000",
      value: "$9,120",
      pl: "+14.0%",
      up: true,
      status: "Raising",
      spark: walk(32, 14, 0.015, 0.06)
    },
    {
      pair: "KILN / AAPLc",
      invested: "$15,000",
      value: "$13,860",
      pl: "Down 7.6%",
      up: false,
      status: "Tranche I released",
      spark: walk(33, 14, -0.01, 0.06)
    },
    {
      pair: "LUMEN / MSFTc",
      invested: "$10,000",
      value: "$9,750",
      pl: "Down 2.5%",
      up: false,
      status: "Tranche III locked",
      spark: walk(34, 14, -0.008, 0.06)
    }
  ] satisfies Position[],
  votes: [
    {
      name: "HELIO / Tranche II",
      detail: "Prototype shipped",
      pct: 71,
      voters: 118,
      of: 148,
      quorum: 50,
      closes: "Closes 2d 4h"
    },
    {
      name: "KILN / Tranche II",
      detail: "1,000 paying users",
      pct: 44,
      voters: 62,
      of: 104,
      quorum: 50,
      closes: "Closes 5d 8h"
    }
  ] satisfies Vote[]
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
