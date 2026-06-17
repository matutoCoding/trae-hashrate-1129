import { useMatchingStore } from '../store';
import { useCourtStore } from '../store';
import { useUserStore } from '../store';
import type { Matching, MatchingStatus, MatchingLevel } from '../mock/matching';
import { validateRequired, validateTimeRange } from '../utils/validation';

interface CreateMatchingParams {
  initiatorId: string;
  initiatorName: string;
  courtId: string;
  courtName: string;
  title: string;
  description?: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  duration: number;
  level: MatchingLevel;
  maxPlayers: number;
  pricePerPerson: number;
  requireApproval: boolean;
  remark?: string;
}

interface UpdateMatchingParams {
  title?: string;
  description?: string;
  matchDate?: string;
  startTime?: string;
  endTime?: string;
  duration?: number;
  level?: MatchingLevel;
  maxPlayers?: number;
  pricePerPerson?: number;
  requireApproval?: boolean;
  remark?: string;
  status?: MatchingStatus;
}

export const matchingService = {
  getMatchingList: (filter?: {
    status?: MatchingStatus;
    level?: MatchingLevel;
    courtId?: string;
    startDate?: string;
    endDate?: string;
  }): Matching[] => {
    const store = useMatchingStore.getState();
    if (filter) {
      return store.filterMatchings(filter);
    }
    return store.matchings;
  },

  getMatchingById: (id: string): Matching | undefined => {
    const store = useMatchingStore.getState();
    return store.getMatchingById(id);
  },

  getMatchingsByUser: (userId: string): Matching[] => {
    const store = useMatchingStore.getState();
    return store.getMatchingsByUser(userId);
  },

  getMatchingsByCourt: (courtId: string): Matching[] => {
    const store = useMatchingStore.getState();
    return store.getMatchingsByCourt(courtId);
  },

  getActiveMatchings: (): Matching[] => {
    const store = useMatchingStore.getState();
    return store.getActiveMatchings();
  },

  getRecommendedMatchings: (userId: string, level?: MatchingLevel, limit: number = 10): Matching[] => {
    const store = useMatchingStore.getState();
    return store.getRecommendedMatchings(userId, level, limit);
  },

  createMatching: (params: CreateMatchingParams): Matching => {
    if (!validateRequired(params.initiatorId)) {
      throw new Error('发起人信息不能为空');
    }
    if (!validateRequired(params.initiatorName)) {
      throw new Error('发起人姓名不能为空');
    }
    if (!validateRequired(params.courtId)) {
      throw new Error('请选择球场');
    }
    if (!validateRequired(params.title)) {
      throw new Error('请输入拼场标题');
    }
    if (!validateRequired(params.matchDate)) {
      throw new Error('请选择日期');
    }
    if (!validateRequired(params.startTime) || !validateRequired(params.endTime)) {
      throw new Error('请选择时间');
    }
    if (!validateTimeRange(params.startTime, params.endTime)) {
      throw new Error('结束时间必须晚于开始时间');
    }
    if (!validateRequired(params.level)) {
      throw new Error('请选择水平要求');
    }
    if (!params.maxPlayers || params.maxPlayers < 2) {
      throw new Error('人数至少为2人');
    }
    if (params.pricePerPerson === undefined || params.pricePerPerson < 0) {
      throw new Error('请输入有效的人均费用');
    }

    const courtStore = useCourtStore.getState();
    const court = courtStore.getCourtById(params.courtId);
    if (!court) {
      throw new Error('球场不存在');
    }

    const userStore = useUserStore.getState();
    const user = userStore.users.find((u) => u.id === params.initiatorId);
    if (!user) {
      throw new Error('用户不存在');
    }

    const store = useMatchingStore.getState();
    const { initiatorId: _initiatorId, initiatorName: _initiatorName, ...matchingData } = params;
    return store.createMatching({
      ...matchingData,
      initiatorId: params.initiatorId,
      initiatorName: params.initiatorName,
    }, user);
  },

  updateMatching: (id: string, params: UpdateMatchingParams): void => {
    const store = useMatchingStore.getState();
    const existingMatching = store.getMatchingById(id);
    if (!existingMatching) {
      throw new Error('拼场不存在');
    }

    if (existingMatching.status !== 'recruiting' && existingMatching.status !== 'full') {
      throw new Error('该拼场状态不允许修改');
    }

    if (params.startTime || params.endTime || params.matchDate) {
      const startTime = params.startTime || existingMatching.startTime;
      const endTime = params.endTime || existingMatching.endTime;
      if (!validateTimeRange(startTime, endTime)) {
        throw new Error('结束时间必须晚于开始时间');
      }
    }

    if (params.maxPlayers !== undefined) {
      if (params.maxPlayers < existingMatching.currentPlayers) {
        throw new Error('最大人数不能小于当前已报名人数');
      }
    }

    store.updateMatching(id, params);
  },

  deleteMatching: (id: string): void => {
    const store = useMatchingStore.getState();
    const existingMatching = store.getMatchingById(id);
    if (!existingMatching) {
      throw new Error('拼场不存在');
    }

    if (existingMatching.status === 'completed') {
      throw new Error('已完成的拼场无法删除');
    }

    if (existingMatching.currentPlayers > 1) {
      throw new Error('已有其他成员报名，请先取消或让成员退出');
    }

    store.deleteMatching(id);
  },

  cancelMatching: (id: string, reason?: string): void => {
    const store = useMatchingStore.getState();
    const existingMatching = store.getMatchingById(id);
    if (!existingMatching) {
      throw new Error('拼场不存在');
    }

    if (existingMatching.status === 'completed' || existingMatching.status === 'cancelled') {
      throw new Error('该拼场状态不允许取消');
    }

    store.cancelMatching(id, reason);
  },

  completeMatching: (id: string): void => {
    const store = useMatchingStore.getState();
    const existingMatching = store.getMatchingById(id);
    if (!existingMatching) {
      throw new Error('拼场不存在');
    }

    if (existingMatching.status !== 'full' && existingMatching.status !== 'recruiting') {
      throw new Error('该拼场状态不允许标记为已完成');
    }

    store.completeMatching(id);
  },

  joinMatching: (
    id: string,
    userId: string,
    realName: string,
    level?: MatchingLevel
  ): Matching => {
    if (!validateRequired(id)) {
      throw new Error('拼场信息不能为空');
    }
    if (!validateRequired(userId)) {
      throw new Error('用户信息不能为空');
    }
    if (!validateRequired(realName)) {
      throw new Error('姓名不能为空');
    }

    const store = useMatchingStore.getState();
    const existingMatching = store.getMatchingById(id);
    if (!existingMatching) {
      throw new Error('拼场不存在');
    }

    if (existingMatching.status !== 'recruiting') {
      throw new Error('该拼场已停止招募');
    }

    if (existingMatching.currentPlayers >= existingMatching.maxPlayers) {
      throw new Error('该拼场人数已满');
    }

    if (existingMatching.initiatorId === userId) {
      throw new Error('不能加入自己发起的拼场');
    }

    if (existingMatching.players.some((p) => p.userId === userId)) {
      throw new Error('您已报名该拼场');
    }

    if (existingMatching.level !== 'any' && level && level !== existingMatching.level) {
      throw new Error(`该拼场要求水平为${existingMatching.level}`);
    }

    const userStore = useUserStore.getState();
    const user = userStore.users.find((u) => u.id === userId);
    if (!user) {
      throw new Error('用户不存在');
    }

    const updatedMatching = store.joinMatching(id, user, level);
    if (!updatedMatching) {
      throw new Error('报名失败');
    }

    return updatedMatching;
  },

  leaveMatching: (id: string, userId: string): Matching => {
    if (!validateRequired(id)) {
      throw new Error('拼场信息不能为空');
    }
    if (!validateRequired(userId)) {
      throw new Error('用户信息不能为空');
    }

    const store = useMatchingStore.getState();
    const existingMatching = store.getMatchingById(id);
    if (!existingMatching) {
      throw new Error('拼场不存在');
    }

    if (existingMatching.initiatorId === userId) {
      throw new Error('发起人不能退出拼场，请取消拼场');
    }

    if (!existingMatching.players.some((p) => p.userId === userId)) {
      throw new Error('您未报名该拼场');
    }

    if (existingMatching.status !== 'recruiting' && existingMatching.status !== 'full') {
      throw new Error('该拼场状态不允许退出');
    }

    const updatedMatching = store.leaveMatching(id, userId);
    if (!updatedMatching) {
      throw new Error('退出失败');
    }

    return updatedMatching;
  },

  getMyMatchings: (userId: string): {
    initiated: Matching[];
    joined: Matching[];
  } => {
    const allMatchings = matchingService.getMatchingsByUser(userId);
    const initiated = allMatchings.filter((m) => m.initiatorId === userId);
    const joined = allMatchings.filter((m) => m.initiatorId !== userId);
    return { initiated, joined };
  },

  getMatchingStats: (userId: string): {
    total: number;
    initiated: number;
    joined: number;
    completed: number;
    recruiting: number;
  } => {
    const allMatchings = matchingService.getMatchingsByUser(userId);
    return {
      total: allMatchings.length,
      initiated: allMatchings.filter((m) => m.initiatorId === userId).length,
      joined: allMatchings.filter((m) => m.initiatorId !== userId).length,
      completed: allMatchings.filter((m) => m.status === 'completed').length,
      recruiting: allMatchings.filter((m) => m.status === 'recruiting' || m.status === 'full').length,
    };
  },

  searchMatchings: (keyword: string, level?: MatchingLevel): Matching[] => {
    const store = useMatchingStore.getState();
    const activeMatchings = store.getActiveMatchings();
    return activeMatchings.filter((m) => {
      if (level && m.level !== level && m.level !== 'any') return false;
      if (keyword) {
        const lowerKeyword = keyword.toLowerCase();
        return (
          m.title.toLowerCase().includes(lowerKeyword) ||
          m.description?.toLowerCase().includes(lowerKeyword) ||
          m.courtName.toLowerCase().includes(lowerKeyword)
        );
      }
      return true;
    });
  },

  isUserJoined: (matchingId: string, userId: string): boolean => {
    const matching = matchingService.getMatchingById(matchingId);
    if (!matching) return false;
    return matching.players.some((p) => p.userId === userId);
  },

  isFull: (matchingId: string): boolean => {
    const matching = matchingService.getMatchingById(matchingId);
    if (!matching) return true;
    return matching.currentPlayers >= matching.maxPlayers;
  },

  getRemainingSlots: (matchingId: string): number => {
    const matching = matchingService.getMatchingById(matchingId);
    if (!matching) return 0;
    return matching.maxPlayers - matching.currentPlayers;
  },
};
