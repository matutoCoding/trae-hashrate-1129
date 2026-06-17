import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { matching, type Matching, type MatchingStatus, type MatchingLevel, type MatchingPlayer } from '../mock/matching';
import type { User } from '../mock/users';
import { getLocalStorage, setLocalStorage } from '../utils/storage';

interface MatchingFilter {
  status?: MatchingStatus;
  level?: MatchingLevel;
  courtId?: string;
  startDate?: string;
  endDate?: string;
  initiatorId?: string;
  keyword?: string;
}

interface MatchingState {
  matchings: Matching[];
}

interface MatchingActions {
  getMatchings: (filter?: MatchingFilter) => Matching[];
  getMatchingById: (id: string) => Matching | undefined;
  getMatchingsByCourt: (courtId: string, date?: string) => Matching[];
  getActiveMatchings: () => Matching[];
  getMatchingsByUser: (userId: string) => Matching[];
  createMatching: (data: Omit<Matching, 'id' | 'currentPlayers' | 'players' | 'status' | 'createdAt' | 'updatedAt'>, user: User) => Matching;
  updateMatching: (id: string, data: Partial<Matching>) => Matching | undefined;
  deleteMatching: (id: string) => boolean;
  joinMatching: (matchingId: string, user: User, level?: MatchingLevel) => Matching | undefined;
  leaveMatching: (matchingId: string, userId: string) => Matching | undefined;
  cancelMatching: (id: string, reason?: string) => Matching | undefined;
  completeMatching: (id: string) => boolean;
  filterMatchings: (filter: MatchingFilter) => Matching[];
  getMatchingsByInitiator: (initiatorId: string) => Matching[];
  getMatchingsByStatus: (status: MatchingStatus) => Matching[];
  getRecruitingMatchings: () => Matching[];
  getMatchingsByDateRange: (startDate: string, endDate: string) => Matching[];
  isUserInMatching: (matchingId: string, userId: string) => boolean;
  getRecommendedMatchings: (userId: string, userLevel: MatchingLevel, limit?: number) => Matching[];
  getMatchingsStats: () => { total: number; recruiting: number; full: number; completed: number };
}

const STORAGE_KEY = 'badminton-matching-store';

const getInitialState = (): MatchingState => {
  const stored = getLocalStorage<MatchingState>(STORAGE_KEY);
  if (stored) {
    return stored;
  }
  return {
    matchings: matching,
  };
};

export const useMatchingStore = create<MatchingState & MatchingActions>()(
  persist(
    (set, get) => ({
      ...getInitialState(),

      getMatchings: (filter) => {
        if (!filter) return get().matchings;
        return get().filterMatchings(filter);
      },

      getMatchingById: (id) => {
        return get().matchings.find((m) => m.id === id);
      },

      getMatchingsByCourt: (courtId, date) => {
        return get().matchings.filter((m) => {
          if (m.courtId !== courtId) return false;
          if (date && m.matchDate !== date) return false;
          return true;
        });
      },

      getActiveMatchings: () => {
        return get().matchings.filter((m) => m.status === 'recruiting' || m.status === 'full');
      },

      getMatchingsByUser: (userId) => {
        return get().matchings.filter((m) =>
          m.players.some((p) => p.userId === userId)
        );
      },

      createMatching: (matchingData, initiator) => {
        const now = new Date().toISOString();
        const newMatching: Matching = {
          ...matchingData,
          id: uuidv4(),
          currentPlayers: 1,
          players: [
            {
              userId: initiator.id,
              realName: initiator.realName,
              joinAt: now,
              level: matchingData.level,
            },
          ],
          status: 'recruiting',
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ matchings: [...state.matchings, newMatching] }));
        setLocalStorage(STORAGE_KEY, get());
        return newMatching;
      },

      updateMatching: (id, matchingData) => {
        const existing = get().matchings.find((m) => m.id === id);
        if (!existing) return undefined;

        const now = new Date().toISOString();
        const updated = { ...existing, ...matchingData, updatedAt: now };
        set((state) => ({
          matchings: state.matchings.map((m) =>
            m.id === id ? updated : m
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return updated;
      },

      deleteMatching: (id) => {
        const existing = get().matchings.find((m) => m.id === id);
        if (!existing) return false;

        set((state) => ({
          matchings: state.matchings.filter((m) => m.id !== id),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return true;
      },

      joinMatching: (matchingId, user, level) => {
        const matchingPost = get().matchings.find((m) => m.id === matchingId);
        if (!matchingPost) return undefined;
        if (matchingPost.status !== 'recruiting') return undefined;
        if (matchingPost.currentPlayers >= matchingPost.maxPlayers) return undefined;
        if (matchingPost.players.some((p) => p.userId === user.id)) return undefined;

        const now = new Date().toISOString();
        const newPlayer: MatchingPlayer = {
          userId: user.id,
          realName: user.realName,
          joinAt: now,
          level,
        };

        const newCurrentPlayers = matchingPost.currentPlayers + 1;
        const newStatus: MatchingStatus =
          newCurrentPlayers >= matchingPost.maxPlayers ? 'full' : 'recruiting';

        const updated = {
          ...matchingPost,
          players: [...matchingPost.players, newPlayer],
          currentPlayers: newCurrentPlayers,
          status: newStatus,
          updatedAt: now,
        };

        set((state) => ({
          matchings: state.matchings.map((m) =>
            m.id === matchingId ? updated : m
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return updated;
      },

      leaveMatching: (matchingId, userId) => {
        const matchingPost = get().matchings.find((m) => m.id === matchingId);
        if (!matchingPost) return undefined;
        if (matchingPost.status !== 'recruiting' && matchingPost.status !== 'full') return undefined;
        if (matchingPost.initiatorId === userId) return undefined;

        const playerIndex = matchingPost.players.findIndex((p) => p.userId === userId);
        if (playerIndex === -1) return undefined;

        const now = new Date().toISOString();
        const newCurrentPlayers = matchingPost.currentPlayers - 1;

        const updated = {
          ...matchingPost,
          players: matchingPost.players.filter((p) => p.userId !== userId),
          currentPlayers: newCurrentPlayers,
          status: 'recruiting' as MatchingStatus,
          updatedAt: now,
        };

        set((state) => ({
          matchings: state.matchings.map((m) =>
            m.id === matchingId ? updated : m
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return updated;
      },

      cancelMatching: (id, reason) => {
        const existing = get().matchings.find((m) => m.id === id);
        if (!existing) return undefined;

        const now = new Date().toISOString();
        const updated = {
          ...existing,
          status: 'cancelled' as MatchingStatus,
          remark: reason || existing.remark,
          updatedAt: now,
        };

        set((state) => ({
          matchings: state.matchings.map((m) =>
            m.id === id ? updated : m
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return updated;
      },

      completeMatching: (id) => {
        const existing = get().matchings.find((m) => m.id === id);
        if (!existing) return false;

        const now = new Date().toISOString();
        set((state) => ({
          matchings: state.matchings.map((m) =>
            m.id === id ? { ...m, status: 'completed', updatedAt: now } : m
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
        return true;
      },

      filterMatchings: (filter) => {
        return get().matchings.filter((matching) => {
          if (filter.status && matching.status !== filter.status) return false;
          if (filter.level && matching.level !== filter.level && matching.level !== 'any') return false;
          if (filter.courtId && matching.courtId !== filter.courtId) return false;
          if (filter.startDate && matching.matchDate < filter.startDate) return false;
          if (filter.endDate && matching.matchDate > filter.endDate) return false;
          if (filter.initiatorId && matching.initiatorId !== filter.initiatorId) return false;
          if (filter.keyword) {
            const keyword = filter.keyword.toLowerCase();
            return matching.title.toLowerCase().includes(keyword) ||
                   (matching.description && matching.description.toLowerCase().includes(keyword));
          }
          return true;
        });
      },

      getMatchingsByInitiator: (initiatorId) => {
        return get().matchings.filter((m) => m.initiatorId === initiatorId);
      },

      getMatchingsByStatus: (status) => {
        return get().matchings.filter((m) => m.status === status);
      },

      getRecruitingMatchings: () => {
        return get().matchings.filter((m) => m.status === 'recruiting');
      },

      getMatchingsByDateRange: (startDate, endDate) => {
        return get().matchings.filter(
          (m) => m.matchDate >= startDate && m.matchDate <= endDate
        );
      },

      isUserInMatching: (matchingId, userId) => {
        const matchingPost = get().matchings.find((m) => m.id === matchingId);
        return matchingPost?.players.some((p) => p.userId === userId) || false;
      },

      getRecommendedMatchings: (userId, userLevel, limit = 10) => {
        const levelOrder: Record<MatchingLevel, number> = {
          beginner: 1,
          intermediate: 2,
          advanced: 3,
          any: 4,
        };

        return get().matchings
          .filter((m) => {
            if (m.status !== 'recruiting') return false;
            if (m.players.some((p) => p.userId === userId)) return false;
            return true;
          })
          .map((m) => {
            let score = 0;
            if (m.level === 'any' || m.level === userLevel) score += 5;
            const levelDiff = Math.abs(levelOrder[m.level] - levelOrder[userLevel]);
            score += Math.max(0, 3 - levelDiff);
            const remainingSpots = m.maxPlayers - m.currentPlayers;
            score += Math.min(remainingSpots, 3);
            return { matching: m, score };
          })
          .sort((a, b) => b.score - a.score)
          .slice(0, limit)
          .map((item) => item.matching);
      },

      getMatchingsStats: () => {
        const matchings = get().matchings;
        return {
          total: matchings.length,
          recruiting: matchings.filter((m) => m.status === 'recruiting').length,
          full: matchings.filter((m) => m.status === 'full').length,
          completed: matchings.filter((m) => m.status === 'completed').length,
        };
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
