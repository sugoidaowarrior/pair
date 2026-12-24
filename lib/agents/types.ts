export type AgentTone = "pass" | "pending" | "flag";

export type AgentCheck = {
  id: string;
  label: string;
  result: string;
  tone: AgentTone;
  hardGate?: boolean;
  blocked?: boolean;
};

export type AgentX = {
  handle: string;
  url: string;
  name: string | null;
  avatar: string | null;
  followers: number | null;
  tweets: number | null;
  joinedAt: string | null;
  ageDays: number | null;
  projectPosts: number | null;
  timelineCount: number | null;
  verified: boolean;
};

export type AgentEthos = {
  score: number | null;
  level: string | null;
  negative: number | null;
  humanVerified: boolean;
  influencePercentile: number | null;
  ageDays: number | null;
  slashPenalty: number | null;
  profileUrl: string | null;
};

export type AgentTrends = {
  githubRepos: number | null;
  hnStories: number | null;
};

export type ProofAgent = {
  score: number;
  status: "Verified" | "Conditional" | "Reviewing" | "Blocked" | "Offline";
  blocked: boolean;
  priority: number;
  checks: AgentCheck[];
  x: AgentX | null;
  ethos: AgentEthos | null;
  observedAt: number;
};

export type AgentSignalScores = {
  attention: number;
  evidence: number;
  crowding: number;
  whiteSpace: number;
};

export type SignalAgent = {
  pulse: number;
  status: "Hot" | "Warming" | "Quiet" | "Offline";
  checks: AgentCheck[];
  scores: AgentSignalScores;
  confidence: number;
  sources: string[];
  thesis: string;
  observedAt: number;
};

export type AgentRaise = {
  address: string;
  founder: string;
  state: number;
  stateLabel: string;
  committed: string;
  target: string;
  progress: number;
  daysLeft: number;
  deadline: number;
  pool: string | null;
  price: number | null;
  voteOpen: boolean;
  projectToken: string;
  stockToken: string;
  currency: string;
};

export type AgentSite = {
  url: string;
  ok: boolean;
  status: number | null;
  latency: number | null;
};

export type AgentSnapshot = {
  online: boolean;
  observedAt: number;
  handle: string | null;
  project: string;
  proof: ProofAgent;
  signal: SignalAgent;
  raise: AgentRaise | null;
  site: AgentSite;
  trends: AgentTrends;
  error: string | null;
};
