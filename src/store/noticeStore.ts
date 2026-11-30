import { create } from 'zustand';

export interface Notice {
  title: string;
  message: string;
}

interface NoticeState {
  notice: Notice | null;
  showNotice: (notice: Notice) => void;
  closeNotice: () => void;
}

// Rendered once at the root (NoticeDialog), so a notice survives the navigation that usually follows it
// (e.g. back to login after the account is created, or the logout after a password change).
export const useNoticeStore = create<NoticeState>((set) => ({
  notice: null,
  showNotice: (notice) => set({ notice }),
  closeNotice: () => set({ notice: null }),
}));
