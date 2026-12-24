export interface User {
  id: number;
  name: string;
  email: string;
  role: "fan" | "admin";
  created_at: string;
}

export interface AuthResponse {
  token?: string;
  access_token: string;
  token_type: string;
  user: User;
}

export interface UserProfile {
  user: User;
  matchId: string;
  rank: number | null;
  totalPoints: number;
  correctPredictions: number;
  adjacentPredictions: number;
  totalPredictions: number;
  scoredPredictions: number;
  accuracyPercent: number;
  predictions: Array<{
    id: number;
    matchId: string;
    innings: number;
    over: number;
    bucket: PredictionBucket;
    actualRuns: number | null;
    actualBucket: string | null;
    pointsAwarded: number;
    isScored: boolean;
    createdAt: string;
  }>;
}

export interface Innings {
  innings_number: number;
  batting_team: string;
  batting_code: string;
  bowling_team: string;
  bowling_code: string;
  total_runs: number;
  wickets: number;
  legal_balls: number;
  overs_display: string;
  run_rate: string;
  extras: number;
  target: number | null;
  striker: string;
  non_striker: string;
  current_bowler: string;
  is_completed: boolean;
}

export interface BallEvent {
  type: string;
  seq: number;
  matchId: string;
  innings: number;
  over: number;
  ball: number;
  runs: number;
  wicket: boolean;
  batRuns: number;
  extraRuns: number;
  extraType: string | null;
  isLegal: boolean;
  isBoundary: boolean;
  wicketType: string | null;
  dismissedPlayer: string | null;
  batter: string;
  nonStriker: string;
  bowler: string;
  battingTeam: string;
  bowlingTeam: string;
  totalRuns: number;
  totalWickets: number;
  oversDisplay: string;
  runRate: string;
  label: string;
  commentary: string;
  overCompleted: boolean;
  inningsCompleted: boolean;
  matchCompleted: boolean;
  timestamp: string;
}

export interface BatterStat {
  name: string;
  team: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out: boolean;
  strikeRate: number;
}

export interface BowlerStat {
  name: string;
  team: string;
  runs: number;
  legal_balls: number;
  wickets: number;
  wides: number;
  noballs: number;
  overs: string;
  economy: number;
}

export interface MatchData {
  id: string;
  title: string;
  series: string;
  venue: string;
  format: string;
  max_overs: number;
  team_a: string;
  team_a_code: string;
  team_b: string;
  team_b_code: string;
  status: string;
  current_innings: number;
  toss_info: string;
  result_text: string;
  is_simulating: boolean;
  last_seq: number;
  current_start_seq: number;
  match_number: number;
  innings: Innings[];
  last_six: BallEvent[];
  next_predictable_over: number;
  batting_stats: BatterStat[];
  bowling_stats: BowlerStat[];
  updated_at: string;
}

export type PredictionBucket = "0-5" | "6-10" | "11+";

export interface PredictionRecord {
  id: number;
  matchId: string;
  userId: number;
  innings: number;
  over: number;
  bucket: PredictionBucket;
  actualRuns: number | null;
  actualBucket: string | null;
  pointsAwarded: number;
  isScored: boolean;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: number;
  username: string;
  totalPoints: number;
  correctPredictions: number;
  adjacentPredictions: number;
  totalPredictions: number;
}

export interface ChatMessageItem {
  id: number;
  matchId: string;
  userId: number;
  username: string;
  message: string;
  createdAt: string;
}

export interface AskResponse {
  matchId: string;
  question: string;
  answer: string;
  grounded: boolean;
  source: string;
  stats_snapshot: Record<string, string | number>;
}
