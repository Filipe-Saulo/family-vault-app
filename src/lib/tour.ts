// First-use tour: the steps (which tab, which element) and the pure placement of the balloon.
// The texts are in i18n (tour.steps.<id>.*) and the elements register themselves with <TourTarget id>.

export type TourTab = 'homeStack' | 'transactionsStack' | 'chargesStack' | 'categoriesStack' | 'profileStack';

export const TOUR_STEPS = [
  { id: 'homePeriod', tab: 'homeStack' },
  { id: 'homeDashboard', tab: 'homeStack' },
  { id: 'txVoice', tab: 'transactionsStack' },
  { id: 'txNew', tab: 'transactionsStack' },
  { id: 'txRecurring', tab: 'transactionsStack' },
  { id: 'billsImport', tab: 'chargesStack' },
  { id: 'billsApprove', tab: 'chargesStack' },
  { id: 'categoriesNew', tab: 'categoriesStack' },
  { id: 'profileCurrency', tab: 'profileStack' },
  { id: 'profileTutorial', tab: 'profileStack' },
] as const satisfies readonly { id: string; tab: TourTab }[];

export type TourStepId = (typeof TOUR_STEPS)[number]['id'];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Placement {
  /**
   * 'center': no target (absent, not measured yet or off screen), so no arrow and no cut-out.
   * 'bottom': the target is too tall for the balloon above or below it; the balloon sits at the bottom of the
   * screen over it, without an arrow, and the cut-out stays.
   */
  side: 'below' | 'above' | 'center' | 'bottom';
  top: number;
  left: number;
  width: number;
  /** Horizontal position of the arrow inside the balloon (side below/above only). */
  arrowLeft: number;
}

export interface PlacementInput {
  /** The target in window coordinates, or null when it isn't on screen. */
  target: Rect | null;
  screenWidth: number;
  screenHeight: number;
  balloonHeight: number;
  /** Area the balloon must stay inside (status bar, navigation bar). */
  safeTop: number;
  safeBottom: number;
}

export const TOUR_MARGIN = 16;
export const TOUR_GAP = 14;
export const TOUR_ARROW = 14;
export const TOUR_HOLE_PADDING = 6;

/** The target counts only when it has a size and lies whole inside the visible area. */
export function isTargetVisible(target: Rect | null, screenHeight: number, safeTop: number, safeBottom: number): target is Rect {
  if (!target || target.width <= 0 || target.height <= 0) return false;
  return target.y >= safeTop && target.y + target.height <= screenHeight - safeBottom;
}

export function placeBalloon({ target, screenWidth, screenHeight, balloonHeight, safeTop, safeBottom }: PlacementInput): Placement {
  const width = screenWidth - TOUR_MARGIN * 2;
  const left = TOUR_MARGIN;
  if (!isTargetVisible(target, screenHeight, safeTop, safeBottom)) {
    return { side: 'center', top: Math.max(safeTop, (screenHeight - balloonHeight) / 2), left, width, arrowLeft: 0 };
  }

  const arrowLeft = Math.min(
    Math.max(target.x + target.width / 2 - left - TOUR_ARROW / 2, TOUR_MARGIN),
    width - TOUR_MARGIN - TOUR_ARROW
  );
  const holeBottom = target.y + target.height + TOUR_HOLE_PADDING;
  const holeTop = target.y - TOUR_HOLE_PADDING;
  const roomBelow = screenHeight - safeBottom - holeBottom - TOUR_GAP;
  const roomAbove = holeTop - safeTop - TOUR_GAP;

  if (roomBelow >= balloonHeight) {
    return { side: 'below', top: holeBottom + TOUR_GAP, left, width, arrowLeft };
  }
  if (roomAbove >= balloonHeight) {
    return { side: 'above', top: holeTop - TOUR_GAP - balloonHeight, left, width, arrowLeft };
  }
  // Never off screen: the buttons must stay reachable.
  return { side: 'bottom', top: screenHeight - safeBottom - TOUR_MARGIN - balloonHeight, left, width, arrowLeft: 0 };
}
