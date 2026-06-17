import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { users, type User, type UserRole } from '../mock/users';
import { getLocalStorage, setLocalStorage } from '../utils/storage';

interface UserState {
  users: User[];
  currentUser: User | null;
  isLoggedIn: boolean;
}

interface UserActions {
  login: (username: string) => boolean;
  logout: () => void;
  switchRole: (userId: string) => void;
  addUser: (user: Omit<User, 'id' | 'createdAt'>) => void;
  updateUser: (id: string, user: Partial<User>) => void;
  deleteUser: (id: string) => void;
  updateBalance: (userId: string, amount: number) => void;
}

const STORAGE_KEY = 'badminton-user-store';

const getInitialState = (): UserState => {
  const stored = getLocalStorage<UserState>(STORAGE_KEY);
  if (stored) {
    return stored;
  }
  return {
    users,
    currentUser: null,
    isLoggedIn: false,
  };
};

export const useUserStore = create<UserState & UserActions>()(
  persist(
    (set, get) => ({
      ...getInitialState(),

      login: (username: string) => {
        const user = get().users.find(u => u.username === username && u.status === 'active');
        if (user) {
          set({ currentUser: user, isLoggedIn: true });
          setLocalStorage(STORAGE_KEY, get());
          return true;
        }
        return false;
      },

      logout: () => {
        set({ currentUser: null, isLoggedIn: false });
        setLocalStorage(STORAGE_KEY, get());
      },

      switchRole: (userId: string) => {
        const user = get().users.find(u => u.id === userId && u.status === 'active');
        if (user) {
          set({ currentUser: user });
          setLocalStorage(STORAGE_KEY, get());
        }
      },

      addUser: (userData) => {
        const newUser: User = {
          ...userData,
          id: uuidv4(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ users: [...state.users, newUser] }));
        setLocalStorage(STORAGE_KEY, get());
      },

      updateUser: (id, userData) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === id ? { ...u, ...userData } : u
          ),
          currentUser: state.currentUser?.id === id
            ? { ...state.currentUser, ...userData }
            : state.currentUser,
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      deleteUser: (id) => {
        set((state) => ({
          users: state.users.filter((u) => u.id !== id),
          currentUser: state.currentUser?.id === id ? null : state.currentUser,
          isLoggedIn: state.currentUser?.id === id ? false : state.isLoggedIn,
        }));
        setLocalStorage(STORAGE_KEY, get());
      },

      updateBalance: (userId, amount) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId ? { ...u, balance: u.balance + amount } : u
          ),
          currentUser: state.currentUser?.id === userId
            ? { ...state.currentUser, balance: state.currentUser.balance + amount }
            : state.currentUser,
        }));
        setLocalStorage(STORAGE_KEY, get());
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
