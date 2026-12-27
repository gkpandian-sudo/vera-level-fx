import { z } from 'zod';

/**
 * Vera Level FX — Remotion 3D Reel Props & Live Snapshot Schemas
 * Strictly aligned with /data/vera-snapshot.json, instagram/edu_content.py,
 * instagram/captions.py, and instagram/reels/engine_3d.py.
 */

export const REEL_TYPES = [
  'daily',
  'weekly',
  'monthly',
  'trust',
  'edu',
  'transparency',
  'recovery-plan',
  'broker',
  'signup',
  'milestone',
  'trades',
] as const;

export const ReelTypeSchema = z.enum(REEL_TYPES);
export type ReelType = z.infer<typeof ReelTypeSchema>;

export const CameraPresetSchema = z.enum(['cinematic', 'hero', 'desk']);
export type CameraPreset = z.infer<typeof CameraPresetSchema>;

export const LanguageSchema = z.enum(['en', 'tamil']);
export type ReelLanguage = z.infer<typeof LanguageSchema>;

export const SizingSchema = z.object({
  type: z.string().default('lots'),
  value: z.union([z.string(), z.number()]).transform((v) => String(v)),
});
export type TradeSizing = z.infer<typeof SizingSchema>;

export const AccountDataSchema = z.object({
  id: z.number().default(12044019),
  name: z.string().default('Vera Level'),
  accountId: z.number().optional(),
  gain: z.number().default(0),
  absGain: z.number().default(0),
  daily: z.number().default(0),
  monthly: z.number().default(0),
  withdrawals: z.number().default(0),
  deposits: z.number().default(0),
  interest: z.number().default(0),
  profit: z.number().default(0),
  balance: z.number().default(0),
  drawdown: z.number().default(0),
  equity: z.number().default(0),
  equityPercent: z.number().default(100),
  demo: z.boolean().default(false),
  lastUpdateDate: z.string().default(''),
  creationDate: z.string().optional(),
  firstTradeDate: z.string().optional(),
  commission: z.number().default(0),
  currency: z.string().default('USD'),
  profitFactor: z.number().default(0),
  pips: z.number().default(0),
  server: z
    .object({
      name: z.string(),
    })
    .optional(),
  trades: z.number().default(0),
  winRate: z.number().default(0),
  todayDaily: z.number().default(0),
  todayProfit: z.number().default(0),
});
export type AccountData = z.infer<typeof AccountDataSchema>;

export const OpenTradeSchema = z.object({
  openTime: z.string().default(''),
  symbol: z.string(),
  action: z.string().default('Buy'),
  sizing: SizingSchema.default({ type: 'lots', value: '0.01' }),
  openPrice: z.number().default(0),
  tp: z.number().default(0),
  sl: z.number().default(0),
  comment: z.string().default(''),
  profit: z.number().default(0),
  pips: z.number().default(0),
  swap: z.number().default(0),
  magic: z.union([z.string(), z.number()]).optional(),
});
export type OpenTrade = z.infer<typeof OpenTradeSchema>;

export const TradeHistoryItemSchema = z.object({
  openTime: z.string().default(''),
  closeTime: z.string().default(''),
  symbol: z.string(),
  action: z.string().default('Buy'),
  sizing: SizingSchema.default({ type: 'lots', value: '0.01' }),
  openPrice: z.number().default(0),
  closePrice: z.number().default(0),
  tp: z.number().default(0),
  sl: z.number().default(0),
  pips: z.number().default(0),
  profit: z.number().default(0),
  comment: z.string().default(''),
  interest: z.number().default(0),
  commission: z.number().default(0),
});
export type TradeHistoryItem = z.infer<typeof TradeHistoryItemSchema>;

/**
 * Matches vera-snapshot.json dailyGain tuple:
 * [dateString ("MM/DD/YYYY"), cumulativeGainPct, dailyProfitUsd]
 */
export const DailyGainPointSchema = z.tuple([z.string(), z.number(), z.number()]);
export type DailyGainPoint = z.infer<typeof DailyGainPointSchema>;

export const OhlcCandleSchema = z.object({
  time: z.string().default(''),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number().optional(),
});
export type OhlcCandle = z.infer<typeof OhlcCandleSchema>;

export const EduStepSchema = z.union([
  z.tuple([z.string(), z.string()]),
  z.object({
    title: z.string(),
    detail: z.string(),
  }),
]);
export type EduStep = z.infer<typeof EduStepSchema>;

export const EduPayloadSchema = z.object({
  eduType: z.enum(['risk', 'pairs', 'setup']).default('risk'),
  // Risk rule fields (from edu_content.RISK_RULES)
  rule_num: z.string().optional(),
  title: z.string().optional(),
  body: z.string().optional(),
  example_account: z.number().optional(),
  example_risk: z.number().optional(),
  example_rr: z.string().optional(),
  example_target: z.number().optional(),
  tag: z.string().optional(),
  // Pair spotlight fields (from edu_content.PAIRS)
  pair: z.string().optional(),
  full_name: z.string().optional(),
  best_session: z.string().optional(),
  avg_spread: z.string().optional(),
  volatility: z.string().optional(),
  my_edge: z.string().optional(),
  // Trade setup breakdown fields (from edu_content.SETUPS)
  direction: z.string().optional(),
  setup_type: z.string().optional(),
  timeframe: z.string().optional(),
  rr: z.string().optional(),
  steps: z.array(EduStepSchema).optional(),
});
export type EduPayload = z.infer<typeof EduPayloadSchema>;

export const ReelPayloadSchema = z.object({
  reelType: ReelTypeSchema.default('daily'),
  fetchedAt: z.string().default('2026-12-27T00:59:41Z'),
  asOfDate: z.string().optional(),
  lang: LanguageSchema.default('en'),
  account: AccountDataSchema,
  openTrades: z.array(OpenTradeSchema).default([]),
  history: z.array(TradeHistoryItemSchema).default([]),
  dailyGain: z.array(DailyGainPointSchema).default([]),
  monthlyPnl: z.record(z.string(), z.number()).default({}),
  weeklyGain: z.number().nullable().optional(),
  recoveryDay: z.number().int().min(0).default(0),
  milestoneLabel: z.string().optional(),
  ohlc: z.array(OhlcCandleSchema).default([]),
  edu: EduPayloadSchema.optional(),
  showSafeZone: z.boolean().default(false),
  cameraPreset: CameraPresetSchema.default('cinematic'),
  headlineOverride: z.string().optional(),
  subheadOverride: z.string().optional(),
});
export type ReelPayload = z.infer<typeof ReelPayloadSchema>;

export interface MonthlyPnlEntry {
  month: string;
  gainPct: number;
}

export function toMonthlyEntries(
  monthlyPnl: Record<string, number>,
  limit = 6
): MonthlyPnlEntry[] {
  return Object.entries(monthlyPnl)
    .slice(-limit)
    .map(([month, gainPct]) => ({ month, gainPct }));
}

export function normalizeEduSteps(
  steps?: EduStep[]
): Array<{ title: string; detail: string }> {
  if (!steps || steps.length === 0) return [];
  return steps.map((step) =>
    Array.isArray(step)
      ? { title: step[0], detail: step[1] }
      : { title: step.title, detail: step.detail }
  );
}

/**
 * Canonical 30fps durations & thumbnail still hero frames for all 11 Reels
 */
export const REEL_DURATIONS_FRAMES: Record<ReelType, number> = {
  daily: 420, // 14.0s
  weekly: 420, // 14.0s
  monthly: 420, // 14.0s
  trust: 420, // 14.0s
  edu: 450, // 15.0s
  transparency: 420, // 14.0s
  'recovery-plan': 420, // 14.0s
  broker: 390, // 13.0s
  signup: 390, // 13.0s
  milestone: 390, // 13.0s
  trades: 450, // 15.0s
};

export const THUMB_HERO_FRAMES: Record<ReelType, number> = {
  daily: 75,
  weekly: 75,
  monthly: 185,
  trust: 90,
  edu: 85,
  transparency: 75,
  'recovery-plan': 75,
  broker: 75,
  signup: 75,
  milestone: 75,
  trades: 150,
};

/**
 * Seeded from real /data/vera-snapshot.json (2026-12-27T00:59:41Z)
 * so Remotion Studio, Director Console, and default previews reflect genuine live data.
 */
export const defaultReelProps: ReelPayload = {
  reelType: 'daily',
  fetchedAt: '2026-12-27T00:59:41Z',
  asOfDate: '2026-12-27',
  lang: 'en',
  account: {
    id: 12044019,
    name: 'Vera Level',
    accountId: 7916030,
    gain: -99.35,
    absGain: -57.45,
    daily: -1.61,
    monthly: -38.86,
    withdrawals: 1765,
    deposits: 6201.08,
    interest: -309.83,
    profit: -3560.33,
    balance: 872.19,
    drawdown: 99.89,
    equity: 476.24,
    equityPercent: 54.6,
    demo: false,
    lastUpdateDate: '12/27/2026 00:19',
    creationDate: '05/16/2026 13:58',
    firstTradeDate: '02/20/2026 00:00',
    commission: -487.52,
    currency: 'USD',
    profitFactor: 0.79,
    pips: 37914.8,
    server: { name: 'IC' },
    trades: 968,
    winRate: 90.0,
    todayDaily: 0.0,
    todayProfit: 0.37,
  },
  openTrades: [
    {
      openTime: '11/12/2026 17:10',
      symbol: 'AUDCAD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.01' },
      openPrice: 0.9709,
      tp: 0,
      sl: 0,
      comment: 'ETF - I',
      profit: -25.53,
      pips: -366.2,
      swap: 1.27,
      magic: '74638',
    },
    {
      openTime: '11/19/2026 18:10',
      symbol: 'AUDCAD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.05' },
      openPrice: 0.95547,
      tp: 0,
      sl: 0,
      comment: 'ETF - I',
      profit: -73.86,
      pips: -211.9,
      swap: 5.05,
      magic: '74638',
    },
    {
      openTime: '11/24/2026 17:15',
      symbol: 'AUDCAD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.05' },
      openPrice: 0.95048,
      tp: 0,
      sl: 0,
      comment: 'ETF - I',
      profit: -56.47,
      pips: -162,
      swap: 4.6,
      magic: '74638',
    },
    {
      openTime: '12/04/2026 04:30',
      symbol: 'AUDCAD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.05' },
      openPrice: 0.94422,
      tp: 0,
      sl: 0,
      comment: 'ETF - I',
      profit: -34.65,
      pips: -99.4,
      swap: 2.93,
      magic: '74638',
    },
    {
      openTime: '12/14/2026 05:05',
      symbol: 'AUDCAD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.05' },
      openPrice: 0.93677,
      tp: 0,
      sl: 0,
      comment: 'ETF - I',
      profit: -8.68,
      pips: -24.9,
      swap: 1.82,
      magic: '74638',
    },
  ],
  history: [
    {
      openTime: '12/24/2026 01:02',
      closeTime: '12/24/2026 01:07',
      symbol: 'XAUUSD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.01' },
      openPrice: 3622.45,
      closePrice: 3624.42,
      tp: 0,
      sl: 0,
      pips: 197,
      profit: 1.89,
      comment: 'ETF-II[T1/S01]',
      interest: 0,
      commission: -0.08,
    },
    {
      openTime: '12/23/2026 23:54',
      closeTime: '12/24/2026 01:07',
      symbol: 'XAUUSD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.01' },
      openPrice: 3624.29,
      closePrice: 3624.42,
      tp: 0,
      sl: 0,
      pips: 13,
      profit: -1.52,
      comment: 'ETF-II[T1/S01]',
      interest: -1.57,
      commission: -0.08,
    },
    {
      openTime: '12/23/2026 23:48',
      closeTime: '12/23/2026 23:51',
      symbol: 'XAUUSD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.01' },
      openPrice: 3623.83,
      closePrice: 3624.32,
      tp: 0,
      sl: 0,
      pips: 49,
      profit: 0.41,
      comment: 'ETF-II[T1/S01]',
      interest: 0,
      commission: -0.08,
    },
    {
      openTime: '12/23/2026 23:30',
      closeTime: '12/23/2026 23:45',
      symbol: 'XAUUSD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.01' },
      openPrice: 3623.4,
      closePrice: 3624.05,
      tp: 0,
      sl: 0,
      pips: 65,
      profit: 0.57,
      comment: 'ETF-II[T1/S01]',
      interest: 0,
      commission: -0.08,
    },
    {
      openTime: '12/23/2026 23:16',
      closeTime: '12/23/2026 23:28',
      symbol: 'XAUUSD',
      action: 'Buy',
      sizing: { type: 'lots', value: '0.01' },
      openPrice: 3621.9,
      closePrice: 3624.03,
      tp: 0,
      sl: 0,
      pips: 213,
      profit: 2.05,
      comment: 'ETF-II[T1/S01]',
      interest: 0,
      commission: -0.08,
    },
  ],
  dailyGain: [
    ['11/18/2026', -99.66, 11.1],
    ['11/19/2026', -99.64, 13.88],
    ['11/20/2026', -99.64, 5.39],
    ['11/23/2026', -99.63, 13.1],
    ['11/24/2026', -99.63, 8.49],
    ['11/25/2026', -99.62, 19.09],
    ['11/26/2026', -99.62, 4.29],
    ['11/27/2026', -99.6, 32.96],
    ['11/30/2026', -99.51, 116.24],
    ['12/01/2026', -99.49, 31.17],
    ['12/02/2026', -99.44, 65.96],
    ['12/03/2026', -99.33, 149.05],
    ['12/04/2026', -99.49, -214.14],
    ['12/07/2026', -99.46, 40.74],
    ['12/08/2026', -99.44, 28.97],
    ['12/09/2026', -99.43, 19.0],
    ['12/10/2026', -99.43, 5.94],
    ['12/11/2026', -99.4, 41.75],
    ['12/14/2026', -99.42, -29.4],
    ['12/15/2026', -99.4, 23.24],
    ['12/16/2026', -99.39, 5.79],
    ['12/17/2026', -99.38, 7.29],
    ['12/18/2026', -99.35, 36.06],
    ['12/21/2026', -99.37, -25.53],
    ['12/23/2026', -99.35, 32.15],
    ['12/24/2026', -99.35, 0.37],
  ],
  monthlyPnl: {
    'Jul 26': 14.2,
    'Aug 26': -18.5,
    'Sep 26': -42.1,
    'Oct 26': 9.4,
    'Nov 26': 133.3,
    'Dec 26': 32.7,
  },
  weeklyGain: 3.17,
  recoveryDay: 42,
  milestoneLabel: '1,000 Verified Live Trades',
  ohlc: [
    { time: '12/23 22:50', open: 3617.1, high: 3619.2, low: 3616.4, close: 3618.8 },
    { time: '12/23 22:55', open: 3618.8, high: 3621.4, low: 3618.1, close: 3620.9 },
    { time: '12/23 23:00', open: 3620.9, high: 3622.6, low: 3620.2, close: 3621.5 },
    { time: '12/23 23:05', open: 3621.5, high: 3622.9, low: 3620.8, close: 3622.3 },
    { time: '12/23 23:10', open: 3622.3, high: 3623.1, low: 3621.4, close: 3621.9 },
    { time: '12/23 23:15', open: 3621.9, high: 3623.6, low: 3621.5, close: 3623.1 },
    { time: '12/23 23:20', open: 3623.1, high: 3624.2, low: 3622.4, close: 3623.8 },
    { time: '12/23 23:25', open: 3623.8, high: 3624.5, low: 3623.2, close: 3624.03 },
    { time: '12/23 23:30', open: 3624.03, high: 3624.4, low: 3623.0, close: 3623.4 },
    { time: '12/23 23:35', open: 3623.4, high: 3624.3, low: 3623.1, close: 3623.9 },
    { time: '12/23 23:40', open: 3623.9, high: 3624.6, low: 3623.4, close: 3624.05 },
    { time: '12/23 23:45', open: 3624.05, high: 3624.4, low: 3623.5, close: 3623.83 },
    { time: '12/23 23:50', open: 3623.83, high: 3624.7, low: 3623.7, close: 3624.32 },
    { time: '12/23 23:55', open: 3624.32, high: 3624.9, low: 3623.6, close: 3624.29 },
    { time: '12/24 00:15', open: 3624.29, high: 3624.6, low: 3622.9, close: 3623.3 },
    { time: '12/24 00:35', open: 3623.3, high: 3623.8, low: 3622.1, close: 3622.6 },
    { time: '12/24 00:55', open: 3622.6, high: 3623.4, low: 3622.0, close: 3622.45 },
    { time: '12/24 01:02', open: 3622.45, high: 3624.2, low: 3622.3, close: 3623.9 },
    { time: '12/24 01:07', open: 3623.9, high: 3624.9, low: 3623.6, close: 3624.42 },
    { time: '12/24 01:12', open: 3624.42, high: 3625.2, low: 3624.1, close: 3624.95 },
  ],
  edu: {
    eduType: 'risk',
    rule_num: '01',
    title: 'Lot Sizing By Balance',
    body: 'Pros risk a percentage of what is left, not what they started with. 0.01 lots per $333 of current balance, capped at 1% risk per trade with ATR sizing.',
    example_account: 1000,
    example_risk: 10,
    example_rr: '1% max risk, ATR-sized per trade',
    example_target: 25,
    tag: 'SIZING',
  },
  showSafeZone: false,
  cameraPreset: 'cinematic',
};
