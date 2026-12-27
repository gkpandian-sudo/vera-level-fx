import type React from 'react';
import type { ReelPayload, ReelType } from '../types/reelProps';
import { DailyReel } from './DailyReel';
import { WeeklyReel } from './WeeklyReel';
import { MonthlyReel } from './MonthlyReel';
import { TrustReel } from './TrustReel';
import { TradesReel } from './TradesReel';
import { EduReel } from './EduReel';
import { TransparencyReel } from './TransparencyReel';
import { RecoveryPlanReel } from './RecoveryPlanReel';
import { BrokerReel } from './BrokerReel';
import { SignupReel } from './SignupReel';
import { MilestoneReel } from './MilestoneReel';

export {
  DailyReel,
  WeeklyReel,
  MonthlyReel,
  TrustReel,
  TradesReel,
  EduReel,
  TransparencyReel,
  RecoveryPlanReel,
  BrokerReel,
  SignupReel,
  MilestoneReel,
};

export interface ReelActMarker {
  label: string;
  startFrame: number;
  endFrame: number;
}

export interface ReelMeta {
  type: ReelType;
  label: string;
  summary: string;
  acts: ReelActMarker[];
}

export const REEL_COMPONENT_MAP: Record<ReelType, React.FC<ReelPayload>> = {
  daily: DailyReel,
  weekly: WeeklyReel,
  monthly: MonthlyReel,
  trust: TrustReel,
  trades: TradesReel,
  edu: EduReel,
  transparency: TransparencyReel,
  'recovery-plan': RecoveryPlanReel,
  broker: BrokerReel,
  signup: SignupReel,
  milestone: MilestoneReel,
};

export const REEL_METADATA: Record<ReelType, ReelMeta> = {
  daily: {
    type: 'daily',
    label: 'Daily Live Vault',
    summary: 'Balance odometer, 3D equity ribbon, open book, IC Markets card',
    acts: [
      { label: 'Vault Hero', startFrame: 0, endFrame: 125 },
      { label: 'Equity Ribbon', startFrame: 125, endFrame: 245 },
      { label: 'Open Book', startFrame: 245, endFrame: 335 },
      { label: 'Broker Vault', startFrame: 335, endFrame: 420 },
    ],
  },
  weekly: {
    type: 'weekly',
    label: 'Weekly Audit',
    summary: 'Spring return hero, 3D equity ribbon, verified ledger, broker card',
    acts: [
      { label: 'Weekly Hero', startFrame: 0, endFrame: 125 },
      { label: 'Equity Curve', startFrame: 125, endFrame: 240 },
      { label: 'Ledger Stats', startFrame: 240, endFrame: 335 },
      { label: 'Broker Vault', startFrame: 335, endFrame: 420 },
    ],
  },
  monthly: {
    type: 'monthly',
    label: 'Monthly Ledger',
    summary: 'Typographic reveal, 6-month rising 3D bar monoliths, broker card',
    acts: [
      { label: 'Month Reveal', startFrame: 0, endFrame: 95 },
      { label: '3D Bar Monoliths', startFrame: 95, endFrame: 330 },
      { label: 'Broker Vault', startFrame: 330, endFrame: 420 },
    ],
  },
  trust: {
    type: 'trust',
    label: 'Trust & Win Rate',
    summary: 'Coaxial 3D WinRateGyro sweep, honest contradiction, broker card',
    acts: [
      { label: 'Win Rate Gyro', startFrame: 0, endFrame: 165 },
      { label: 'Honest Audit', startFrame: 165, endFrame: 330 },
      { label: 'Broker Vault', startFrame: 330, endFrame: 420 },
    ],
  },
  trades: {
    type: 'trades',
    label: 'Last 5 Trades',
    summary: '3D OHLC candlesticks, BUY/EXIT beacons, net P&L reveal, broker card',
    acts: [
      { label: '3D Candles', startFrame: 0, endFrame: 250 },
      { label: 'Net P&L Tape', startFrame: 250, endFrame: 355 },
      { label: 'Broker Vault', startFrame: 355, endFrame: 450 },
    ],
  },
  edu: {
    type: 'edu',
    label: 'Trading Education',
    summary: 'Risk rules, pair spotlight, or 4-step confluence setup + broker card',
    acts: [
      { label: 'Title Monolith', startFrame: 0, endFrame: 125 },
      { label: 'Playbook Slab', startFrame: 125, endFrame: 335 },
      { label: 'Broker CTA', startFrame: 335, endFrame: 450 },
    ],
  },
  transparency: {
    type: 'transparency',
    label: 'Full Transparency',
    summary: 'Crimson drawdown audit, What Happened / What Changed, follow CTA',
    acts: [
      { label: 'Drawdown Hero', startFrame: 0, endFrame: 120 },
      { label: 'What Happened', startFrame: 120, endFrame: 235 },
      { label: 'What Changed', startFrame: 235, endFrame: 345 },
      { label: 'Follow CTA', startFrame: 345, endFrame: 420 },
    ],
  },
  'recovery-plan': {
    type: 'recovery-plan',
    label: 'Rebuild Actuals',
    summary: 'Rebuild Day N hero, rules & live actuals (no projections), broker card',
    acts: [
      { label: 'Day N Hero', startFrame: 0, endFrame: 120 },
      { label: 'Rules & Actuals', startFrame: 120, endFrame: 325 },
      { label: 'Broker Vault', startFrame: 325, endFrame: 420 },
    ],
  },
  broker: {
    type: 'broker',
    label: 'IC Markets Spotlight',
    summary: 'Institutional broker showcase, Raw Spread specs, IB #91936 card',
    acts: [
      { label: 'Vault Hero', startFrame: 0, endFrame: 130 },
      { label: 'Raw Specs', startFrame: 130, endFrame: 270 },
      { label: 'Broker Vault', startFrame: 270, endFrame: 390 },
    ],
  },
  signup: {
    type: 'signup',
    label: 'Account Onboarding',
    summary: '4-step Raw Spread onboarding walkthrough + honest IB disclosure',
    acts: [
      { label: 'Hero Invite', startFrame: 0, endFrame: 115 },
      { label: '4-Step Guide', startFrame: 115, endFrame: 285 },
      { label: 'Broker Vault', startFrame: 285, endFrame: 390 },
    ],
  },
  milestone: {
    type: 'milestone',
    label: 'Live Milestone',
    summary: 'Event milestone vault reveal, audited actuals, IC Markets card',
    acts: [
      { label: 'Milestone Hero', startFrame: 0, endFrame: 130 },
      { label: 'Audited Actuals', startFrame: 130, endFrame: 285 },
      { label: 'Broker Vault', startFrame: 285, endFrame: 390 },
    ],
  },
};
