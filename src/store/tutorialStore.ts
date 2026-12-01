import { create } from 'zustand';

interface TutorialState {
  isOpen: boolean;
  openTutorial: () => void;
  closeTutorial: () => void;
}

// Rendered once at the root (Tutorial), above the tabs: opened on a user's first login on this device
// and by "Ver tutorial" in the profile.
export const useTutorialStore = create<TutorialState>((set) => ({
  isOpen: false,
  openTutorial: () => set({ isOpen: true }),
  closeTutorial: () => set({ isOpen: false }),
}));
