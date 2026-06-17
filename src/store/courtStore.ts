import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { courts, type Court, type CourtType, type CourtStatus } from '../mock/courts';
import { getLocalStorage, setLocalStorage } from '../utils/storage';

interface CourtFilter {
  type?: CourtType;
  status?: CourtStatus;
  name?: string;
}

interface CourtState {
  courts: Court[];
}

interface CourtActions {
  addCourt: (court: Omit<Court, 'id' | 'createdAt'>) => Court;
  updateCourt: (id: string, court: Partial<Court>) => void;
  deleteCourt: (id: string) => void;
  getCourtById: (id: string) => Court | undefined;
  filterCourts: (filter: CourtFilter) => Court[];
  getAvailableCourts: () => Court[];
  getCourtsByType: (type: CourtType) => Court[];
}

const STORAGE_KEY = 'badminton-court-store';

const getInitialState = (): CourtState => {
  const stored = getLocalStorage<CourtState>(STORAGE_KEY);
  if (stored) {
    return stored;
  }
  return {
    courts,
  };
};

export const useCourtStore = create<CourtState & CourtActions>()(
  persist(
    (set, get) => ({
      ...getInitialState(),

      addCourt: (courtData) => {
        const newCourt: Court = {
          ...courtData,
          id: uuidv4(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ courts: [...state.courts, newCourt] }));
        setLocalStorage(STORAGE_KEY, get());
        return newCourt;
      },

      updateCourt: (id, courtData) => {
        set((state) => ({
          courts: state.courts.map((c) =>
            c.id === id ? { ...c, ...courtData } : c
          ),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      deleteCourt: (id) => {
        set((state) => ({
          courts: state.courts.filter((c) => c.id !== id),
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      getCourtById: (id) => {
        return get().courts.find((c) => c.id === id);
      },

      filterCourts: (filter) => {
        return get().courts.filter((court) => {
          if (filter.type && court.type !== filter.type) return false;
          if (filter.status && court.status !== filter.status) return false;
          if (filter.name && !court.name.includes(filter.name)) return false;
          return true;
        });
      },

      getAvailableCourts: () => {
        return get().courts.filter((c) => c.status === 'available');
      },

      getCourtsByType: (type) => {
        return get().courts.filter((c) => c.type === type);
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
