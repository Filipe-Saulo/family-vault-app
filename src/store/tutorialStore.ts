import { create } from 'zustand';

interface TutorialState {
  isOpen: boolean;
  /** The welcome page comes first; 'steps' shows the balloons over the tabs. */
  phase: 'welcome' | 'steps';
  stepIndex: number;
  /** The tour only shows over the tabs (not over the "complete your profile" screen). */
  tabsMounted: boolean;
  openTutorial: () => void;
  closeTutorial: () => void;
  startSteps: () => void;
  goToStep: (index: number) => void;
  setTabsMounted: (mounted: boolean) => void;
}

// Rendered once at the root (Tour), above the tabs: opened on a user's first login on this device
// and by "Ver tutorial" in the profile.
export const useTutorialStore = create<TutorialState>((set) => ({
  isOpen: false,
  phase: 'welcome',
  stepIndex: 0,
  tabsMounted: false,
  openTutorial: () => set({ isOpen: true, phase: 'welcome', stepIndex: 0 }),
  closeTutorial: () => set({ isOpen: false, phase: 'welcome', stepIndex: 0 }),
  startSteps: () => set({ phase: 'steps', stepIndex: 0 }),
  goToStep: (stepIndex) => set({ stepIndex }),
  setTabsMounted: (tabsMounted) => set({ tabsMounted }),
}));
