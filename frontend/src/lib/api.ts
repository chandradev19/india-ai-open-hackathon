import type {
  AskResponse,
  AuthResponse,
  BallEvent,
  ChatMessageItem,
  LeaderboardEntry,
  MatchData,
  PredictionBucket,
  PredictionRecord,
  User,
  UserProfile,
} from "./types";

export const API_BASE =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");

export const WS_BASE =
  (process.env.NEXT_PUBLIC_WS_URL || API_BASE.replace(/^http/, "ws")).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody.detail === "string") {
        detail = errBody.detail;
      } else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) {
        detail = errBody.detail[0].msg;
      }
    } catch {
      // ignore json parse error
    }
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as T;
}

export const api = {
  health: () => request<{ status: string; database: string; simulator_running: boolean; ai_configured: boolean }>("/api/health"),

  signup: (name: string, email: string, password: string) =>
    request<AuthResponse>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  me: (token: string) => request<User>("/api/auth/me", {}, token),

  profile: (token: string, matchId = "demo") =>
    request<UserProfile>(`/api/auth/profile?match_id=${encodeURIComponent(matchId)}`, {}, token),

  getMatches: () => request<MatchData[]>("/api/matches"),

  getMatch: (matchId: string) => request<MatchData>(`/api/matches/${encodeURIComponent(matchId)}`),

  getBalls: (matchId: string, since = 0) =>
    request<{ matchId: string; since: number; count: number; lastSeq: number; balls: BallEvent[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/balls?since=${since}`
    ),

  submitPrediction: (
    matchId: string,
    payload: { bucket: PredictionBucket; innings?: number; over?: number },
    token: string
  ) =>
    request<PredictionRecord>(
      `/api/matches/${encodeURIComponent(matchId)}/predictions`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),

  getMyPredictions: (matchId: string, token: string) =>
    request<PredictionRecord[]>(
      `/api/matches/${encodeURIComponent(matchId)}/predictions/me`,
      {},
      token
    ),

  getLeaderboard: (matchId: string) =>
    request<{ matchId: string; entries: LeaderboardEntry[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/leaderboard`
    ),

  getChat: (matchId: string) =>
    request<{ matchId: string; messages: ChatMessageItem[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/chat`
    ),

  postChat: (matchId: string, text: string, token: string) =>
    request<ChatMessageItem>(
      `/api/matches/${encodeURIComponent(matchId)}/chat`,
      {
        method: "POST",
        body: JSON.stringify({ text, message: text }),
      },
      token
    ),

  askMatch: (matchId: string, question: string) =>
    request<AskResponse>(`/api/matches/${encodeURIComponent(matchId)}/ask`, {
      method: "POST",
      body: JSON.stringify({ question }),
    }),

  simulate: (
    matchId: string,
    action: "start" | "pause" | "step" | "reset",
    count: number,
    token: string
  ) =>
    request<{
      matchId: string;
      action: string;
      is_simulating: boolean;
      last_seq: number;
      generated_balls: BallEvent[];
      message: string;
    }>(
      `/api/matches/${encodeURIComponent(matchId)}/simulate`,
      {
        method: "POST",
        body: JSON.stringify({ action, count }),
      },
      token
    ),

  adminOverview: (token: string) =>
    request<{
      stats: Record<string, number | boolean>;
      matches: Array<{
        id: string;
        title: string;
        status: string;
        is_simulating: boolean;
        last_seq: number;
        current_innings: number;
        match_number: number;
      }>;
      users: Array<{ id: number; name: string; email: string; role: string; created_at: string }>;
      recent_chat: Array<{
        id: number;
        match_id: string;
        username: string;
        message: string;
        is_blocked: boolean;
        moderation_reason: string | null;
        created_at: string;
      }>;
    }>("/api/admin/overview", {}, token),
};
