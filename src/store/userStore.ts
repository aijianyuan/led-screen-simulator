import { create } from 'zustand';
import type { UserProfile, UserRole } from '@/types/user.types';
import { signInAdmin, signOutAdmin } from '@/services/cabinetLibraryService';

const STORAGE_KEY = 'led-screen-user';

function loadUser(): UserProfile | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as UserProfile) : null;
  } catch {
    return null;
  }
}

interface UserStore {
  user: UserProfile | null;
  adminLoginError: string;
  login: (name: string, role: UserRole) => void;
  loginAdmin: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const useUserStore = create<UserStore>()((set) => ({
  user: loadUser(),
  adminLoginError: '',
  login: (name, role) => {
    const user: UserProfile = { name, role };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    set({ user, adminLoginError: '' });
  },
  loginAdmin: async (email, password) => {
    set({ adminLoginError: '' });
    try {
      await signInAdmin(email, password);
      const user: UserProfile = { name: email, role: 'admin' };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      set({ user });
    } catch {
      set({ adminLoginError: '邮箱或密码错误，请重试' });
    }
  },
  logout: () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const u = JSON.parse(stored) as UserProfile;
        if (u.role === 'admin') signOutAdmin();
      } catch {}
    }
    localStorage.removeItem(STORAGE_KEY);
    set({ user: null, adminLoginError: '' });
  },
}));
