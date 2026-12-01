import { hasSeenTutorial, markTutorialSeen } from '@/lib/tutorial';

describe('tutorial', () => {
  it('starts unseen and stays seen after it is marked', () => {
    expect(hasSeenTutorial('user-a')).toBe(false);

    markTutorialSeen('user-a');

    expect(hasSeenTutorial('user-a')).toBe(true);
  });

  it('keeps the mark per user', () => {
    markTutorialSeen('user-b');

    expect(hasSeenTutorial('user-c')).toBe(false);
  });
});
