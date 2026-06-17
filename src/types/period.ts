export type CycleType = 'weekly' | 'biweekly' | 'monthly';

export type PeriodRuleStatus = 'active' | 'paused' | 'expired';

export interface PeriodRule {
  id: string;
  name: string;
  cycleType: CycleType;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  courtIds: string[];
  participantIds: string[];
  weeksCount: number;
  startDate: string;
  status: PeriodRuleStatus;
}
