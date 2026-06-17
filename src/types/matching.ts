export type MatchingPostStatus = 'recruiting' | 'full' | 'cancelled' | 'completed';

export type MatchingApplicantStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface MatchingApplicant {
  id: string;
  postId: string;
  userId: string;
  status: MatchingApplicantStatus;
  appliedAt: string;
}

export interface MatchingPost {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  courtId: string;
  courtName: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  maxPlayers: number;
  currentPlayers: number;
  shareAmount: number;
  status: MatchingPostStatus;
  description: string;
  applicants: MatchingApplicant[];
  createdAt: string;
}
