import { isTargetVisible, placeBalloon, TOUR_GAP, TOUR_HOLE_PADDING, TOUR_MARGIN, TOUR_STEPS } from '@/lib/tour';

const screen = { screenWidth: 400, screenHeight: 800, safeTop: 30, safeBottom: 20 };

describe('tour steps', () => {
  it('has the 10 approved steps, with unique ids, in tab order', () => {
    expect(TOUR_STEPS.map((step) => step.id)).toEqual([
      'homePeriod',
      'homeDashboard',
      'txVoice',
      'txNew',
      'txRecurring',
      'billsImport',
      'billsApprove',
      'categoriesNew',
      'profileCurrency',
      'profileTutorial',
    ]);
    expect(TOUR_STEPS.map((step) => step.tab)).toEqual([
      'homeStack',
      'homeStack',
      'transactionsStack',
      'transactionsStack',
      'transactionsStack',
      'chargesStack',
      'chargesStack',
      'categoriesStack',
      'profileStack',
      'profileStack',
    ]);
  });
});

describe('placeBalloon', () => {
  it('puts the balloon below a target near the top, with the arrow under its center', () => {
    const target = { x: 300, y: 60, width: 80, height: 40 };
    const placement = placeBalloon({ ...screen, target, balloonHeight: 150 });
    expect(placement.side).toBe('below');
    expect(placement.top).toBe(60 + 40 + TOUR_HOLE_PADDING + TOUR_GAP);
    expect(placement.left).toBe(TOUR_MARGIN);
    expect(placement.width).toBe(400 - TOUR_MARGIN * 2);
    expect(placement.arrowLeft).toBe(340 - TOUR_MARGIN - 7);
  });

  it('puts the balloon above a target near the bottom', () => {
    const target = { x: 20, y: 650, width: 360, height: 50 };
    const placement = placeBalloon({ ...screen, target, balloonHeight: 150 });
    expect(placement.side).toBe('above');
    expect(placement.top).toBe(650 - TOUR_HOLE_PADDING - TOUR_GAP - 150);
  });

  it('keeps the balloon on screen when the target is too tall for either side', () => {
    const target = { x: 16, y: 100, width: 368, height: 600 };
    const placement = placeBalloon({ ...screen, target, balloonHeight: 150 });
    expect(placement.side).toBe('bottom');
    expect(placement.top).toBe(800 - 20 - TOUR_MARGIN - 150);
  });

  it('keeps the arrow inside the balloon for a target at the edge', () => {
    const target = { x: 0, y: 60, width: 10, height: 10 };
    expect(placeBalloon({ ...screen, target, balloonHeight: 100 }).arrowLeft).toBe(TOUR_MARGIN);
  });

  it('centers the balloon without a target', () => {
    const placement = placeBalloon({ ...screen, target: null, balloonHeight: 200 });
    expect(placement).toEqual({ side: 'center', top: 300, left: TOUR_MARGIN, width: 368, arrowLeft: 0 });
  });

  it('centers the balloon when the target is off screen or has no size', () => {
    expect(placeBalloon({ ...screen, target: { x: 0, y: 900, width: 50, height: 50 }, balloonHeight: 100 }).side).toBe('center');
    expect(placeBalloon({ ...screen, target: { x: 0, y: 100, width: 0, height: 0 }, balloonHeight: 100 }).side).toBe('center');
  });
});

describe('isTargetVisible', () => {
  it('needs the whole target inside the safe area', () => {
    expect(isTargetVisible({ x: 0, y: 30, width: 10, height: 10 }, 800, 30, 20)).toBe(true);
    expect(isTargetVisible({ x: 0, y: 775, width: 10, height: 10 }, 800, 30, 20)).toBe(false);
    expect(isTargetVisible(null, 800, 30, 20)).toBe(false);
  });
});
