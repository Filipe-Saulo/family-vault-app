import { useEffect, useRef, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import type { TourStepId } from '@/lib/tour';

// Mounted elements the tour can point at, by step id. Not state: the tour reads it when it measures.
const targets = new Map<TourStepId, View>();

export function getTourTarget(id: TourStepId): View | undefined {
  return targets.get(id);
}

interface TourTargetProps extends ViewProps {
  id: TourStepId;
  /** false keeps the View (and its children mounted) but doesn't register it, e.g. for every card but the first. */
  enabled?: boolean;
  children: ReactNode;
}

/** Wraps an element of a screen so the tour can light it up. Renders a plain View. */
export function TourTarget({ id, enabled = true, children, ...props }: TourTargetProps) {
  const ref = useRef<View>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || !enabled) return;
    targets.set(id, node);
    return () => {
      if (targets.get(id) === node) targets.delete(id);
    };
  }, [id, enabled]);

  return (
    <View ref={ref} collapsable={false} {...props}>
      {children}
    </View>
  );
}
