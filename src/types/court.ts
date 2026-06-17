export type CourtType = 'indoor' | 'outdoor';

export type CourtStatus = 'active' | 'maintenance' | 'inactive';

export interface Court {
  id: string;
  name: string;
  type: CourtType;
  pricePerHour: number;
  status: CourtStatus;
  description?: string;
}
