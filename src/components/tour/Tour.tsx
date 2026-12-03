import { StackActions } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { initialWindowMetrics, SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { placeBalloon, TOUR_ARROW, TOUR_HOLE_PADDING, TOUR_STEPS, type Rect } from '@/lib/tour';
import { hasSeenTutorial, markTutorialSeen } from '@/lib/tutorial';
import { navigationRef } from '@/navigation/navigationRef';
import { useAuthStore } from '@/store/authStore';
import { useTutorialStore } from '@/store/tutorialStore';

import { getTourTarget } from './TourTarget';

const logo = require('../../../assets/logo.png');

const DIM = 'rgba(0, 0, 0, 0.72)';
const MEASURE_INTERVAL_MS = 100;
const MEASURE_TIMEOUT_MS = 1500;
/** After the first measure, the target is measured again so the cut-out follows a layout that changes (data loading). */
const REMEASURE_INTERVAL_MS = 400;

type Step = (typeof TOUR_STEPS)[number];

/** Opens the step's tab on its first screen (a stack left deeper, e.g. on a form, goes back to the top). */
function openStepTab(step: Step) {
  if (!navigationRef.isReady()) return;
  const tabRoute = navigationRef.getRootState()?.routes.find((route) => route.name === step.tab);
  const stack = tabRoute?.state;
  if (stack?.key && (stack.index ?? 0) > 0) {
    navigationRef.dispatch({ ...StackActions.popToTop(), target: stack.key });
  }
  // The root navigator is the tab bar; its route names aren't typed on the untyped ref.
  (navigationRef.navigate as (name: string) => void)(step.tab);
}

/** Measures the step's target until it is mounted and laid out; null after the timeout (centered balloon). */
function useTargetRect(step: Step | null): { rect: Rect | null; isMeasuring: boolean } {
  const [result, setResult] = useState<{ id: string | null; rect: Rect | null; done: boolean }>({
    id: null,
    rect: null,
    done: false,
  });

  useEffect(() => {
    // BalloonStep is keyed by the step, so each step starts from the initial (not measured) result.
    if (!step) return;
    let cancelled = false;
    const startedAt = Date.now();
    let timer: ReturnType<typeof setTimeout>;

    const attempt = () => {
      if (cancelled) return;
      const node = getTourTarget(step.id);
      const retryOrGiveUp = () => {
        if (cancelled) return;
        if (Date.now() - startedAt >= MEASURE_TIMEOUT_MS) {
          setResult({ id: step.id, rect: null, done: true });
        } else {
          timer = setTimeout(attempt, MEASURE_INTERVAL_MS);
        }
      };
      if (!node) {
        retryOrGiveUp();
        return;
      }
      node.measureInWindow((x, y, width, height) => {
        if (cancelled) return;
        if (width > 0 && height > 0) {
          setResult((previous) =>
            previous.done &&
            previous.rect &&
            previous.rect.x === x &&
            previous.rect.y === y &&
            previous.rect.width === width &&
            previous.rect.height === height
              ? previous
              : { id: step.id, rect: { x, y, width, height }, done: true }
          );
          timer = setTimeout(attempt, REMEASURE_INTERVAL_MS);
        } else retryOrGiveUp();
      });
    };

    // Lets the tab switch and the screen lay out before the first measure.
    timer = setTimeout(attempt, MEASURE_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [step]);

  const isCurrent = step !== null && result.id === step.id;
  return { rect: isCurrent ? result.rect : null, isMeasuring: !isCurrent || !result.done };
}

function WelcomePage({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  const { t } = useTranslation();
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="h-12 flex-row justify-end px-4">
        <Button variant="ghost" onPress={onSkip}>
          <Text>{t('tour.skip')}</Text>
        </Button>
      </View>
      <View className="flex-1 items-center justify-center gap-4 px-8">
        <Image source={logo} className="mb-4 h-40 w-40" resizeMode="contain" accessibilityIgnoresInvertColors />
        <Text variant="h3" className="text-center">
          {t('tour.welcome.title')}
        </Text>
        <Text className="text-center text-base text-muted-foreground">{t('tour.welcome.description')}</Text>
      </View>
      <View className="px-6 pb-6">
        <Button size="lg" onPress={onStart}>
          <Text>{t('tour.start')}</Text>
        </Button>
      </View>
    </SafeAreaView>
  );
}

interface BalloonStepProps {
  step: Step;
  index: number;
  onNext: () => void;
  onSkip: () => void;
}

function BalloonStep({ step, index, onNext, onSkip }: BalloonStepProps) {
  const { t } = useTranslation();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { rect, isMeasuring } = useTargetRect(step);
  const [balloonHeight, setBalloonHeight] = useState(0);
  const insets = initialWindowMetrics?.insets;
  const placement = placeBalloon({
    target: rect,
    screenWidth,
    screenHeight,
    balloonHeight,
    safeTop: insets?.top ?? 0,
    safeBottom: insets?.bottom ?? 0,
  });
  const isLast = index === TOUR_STEPS.length - 1;
  const hasHole = placement.side !== 'center' && rect !== null;
  const hasArrow = placement.side === 'below' || placement.side === 'above';
  const hole = hasHole
    ? {
        top: rect.y - TOUR_HOLE_PADDING,
        left: rect.x - TOUR_HOLE_PADDING,
        width: rect.width + TOUR_HOLE_PADDING * 2,
        height: rect.height + TOUR_HOLE_PADDING * 2,
      }
    : null;

  return (
    <View style={StyleSheet.absoluteFill}>
      {hole ? (
        <>
          <View style={[styles.dim, { top: 0, left: 0, right: 0, height: Math.max(hole.top, 0) }]} />
          <View style={[styles.dim, { top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }]} />
          <View style={[styles.dim, { top: hole.top, left: 0, width: Math.max(hole.left, 0), height: hole.height }]} />
          <View style={[styles.dim, { top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height }]} />
          <View pointerEvents="none" className="absolute rounded-lg border-2 border-primary" style={hole} />
          {/* The lit element shows through but doesn't take touches during the tour. A transparent View is flattened
              away by the new architecture (and lets touches through), so it is kept and takes the touch itself. */}
          <View collapsable={false} onStartShouldSetResponder={() => true} style={[styles.blocker, hole]} />
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.dimFill]} />
      )}

      {!isMeasuring && (
        <View
          onLayout={(event) => setBalloonHeight(event.nativeEvent.layout.height)}
          className="absolute rounded-xl bg-card p-4"
          style={{ top: placement.top, left: placement.left, width: placement.width, opacity: balloonHeight > 0 ? 1 : 0 }}
          accessibilityViewIsModal
          accessibilityLiveRegion="polite">
          {hasArrow && (
            <View
              className="absolute bg-card"
              style={{
                width: TOUR_ARROW,
                height: TOUR_ARROW,
                left: placement.arrowLeft,
                transform: [{ rotate: '45deg' }],
                ...(placement.side === 'below' ? { top: -TOUR_ARROW / 2 } : { bottom: -TOUR_ARROW / 2 }),
              }}
            />
          )}
          <Text className="mb-1 text-base font-semibold">{t(`tour.steps.${step.id}.title`)}</Text>
          <Text className="text-sm text-muted-foreground">{t(`tour.steps.${step.id}.description`)}</Text>
          <View className="mt-4 flex-row items-center justify-between">
            <Button variant="ghost" size="sm" onPress={onSkip}>
              <Text>{t('tour.skip')}</Text>
            </Button>
            <Text variant="muted" className="text-xs">
              {t('tour.counter', { current: index + 1, total: TOUR_STEPS.length })}
            </Text>
            <Button size="sm" onPress={onNext}>
              <Text>{isLast ? t('tour.finish') : t('tour.next')}</Text>
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}

/** First-use tour: a welcome page, then balloons over each tab. Once per user on this device, or again from the profile. */
export function Tour() {
  const token = useAuthStore((state) => state.token);
  const userId = useAuthStore((state) => state.userId);
  const isOpen = useTutorialStore((state) => state.isOpen);
  const phase = useTutorialStore((state) => state.phase);
  const stepIndex = useTutorialStore((state) => state.stepIndex);
  const tabsMounted = useTutorialStore((state) => state.tabsMounted);
  const openTutorial = useTutorialStore((state) => state.openTutorial);
  const closeTutorial = useTutorialStore((state) => state.closeTutorial);
  const startSteps = useTutorialStore((state) => state.startSteps);
  const goToStep = useTutorialStore((state) => state.goToStep);
  const isVisible = isOpen && token !== null && tabsMounted;
  const step = isVisible && phase === 'steps' ? TOUR_STEPS[stepIndex] : null;

  useEffect(() => {
    if (!token || !userId) {
      // A session that ends with the tour open must not carry it over to the next login.
      closeTutorial();
      return;
    }
    // A token refresh in the middle of the tour re-runs this effect: it must not send the tour back to the welcome page.
    if (!hasSeenTutorial(userId) && !useTutorialStore.getState().isOpen) {
      openTutorial();
    }
  }, [token, userId, openTutorial, closeTutorial]);

  useEffect(() => {
    if (step) openStepTab(step);
  }, [step]);

  const handleFinish = useCallback(() => {
    if (userId) markTutorialSeen(userId);
    closeTutorial();
  }, [userId, closeTutorial]);

  const handleNext = useCallback(() => {
    if (stepIndex >= TOUR_STEPS.length - 1) handleFinish();
    else goToStep(stepIndex + 1);
  }, [stepIndex, goToStep, handleFinish]);

  useEffect(() => {
    if (!isVisible) return;
    // Android back works like "Pular".
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleFinish();
      return true;
    });
    return () => subscription.remove();
  }, [isVisible, handleFinish]);

  if (!isVisible) {
    return null;
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      {step ? (
        <BalloonStep key={step.id} step={step} index={stepIndex} onNext={handleNext} onSkip={handleFinish} />
      ) : (
        <WelcomePage onStart={startSteps} onSkip={handleFinish} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { position: 'absolute', backgroundColor: DIM },
  dimFill: { backgroundColor: DIM },
  blocker: { position: 'absolute' },
});
