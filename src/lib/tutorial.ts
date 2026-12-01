import { appStorage } from '@/lib/mmkv/mmkv-instance';

// "Already seen" mark of the first-use tutorial, per user and per device. It lives in appStorage
// (not cleared on logout), so the tutorial shows once for each user who logs in on this device.
function tutorialSeenKey(userId: string): string {
  return `tutorial.seen.${userId}`;
}

export function hasSeenTutorial(userId: string): boolean {
  return appStorage.getString(tutorialSeenKey(userId)) === 'true';
}

export function markTutorialSeen(userId: string): void {
  appStorage.set(tutorialSeenKey(userId), 'true');
}
