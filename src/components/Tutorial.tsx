import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, FlatList, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/react-native-reusables/utils';
import { hasSeenTutorial, markTutorialSeen } from '@/lib/tutorial';
import { useAuthStore } from '@/store/authStore';
import { useTutorialStore } from '@/store/tutorialStore';

const logo = require('../../assets/logo.png');

const STEP_KEYS = ['welcome', 'bills', 'review', 'control'] as const;

interface TutorialPagerProps {
  onFinish: () => void;
}

function TutorialPager({ onFinish }: TutorialPagerProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<{ key: string; title: string; description: string }>>(null);
  const [index, setIndex] = useState(0);
  const isLast = index === STEP_KEYS.length - 1;
  const steps = STEP_KEYS.map((key) => ({
    key,
    title: t(`tutorial.${key}.title`),
    description: t(`tutorial.${key}.description`),
  }));

  const handleNext = () => {
    if (isLast) {
      onFinish();
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1 });
    setIndex(index + 1);
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="h-12 flex-row justify-end px-4">
        {!isLast && (
          <Button variant="ghost" onPress={onFinish}>
            <Text>{t('tutorial.skip')}</Text>
          </Button>
        )}
      </View>

      <FlatList
        ref={listRef}
        className="flex-1"
        data={steps}
        keyExtractor={(step) => step.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, itemIndex) => ({ length: width, offset: width * itemIndex, index: itemIndex })}
        onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={{ width }} className="items-center justify-center gap-4 px-8">
            <Image source={logo} className="mb-4 h-40 w-40" resizeMode="contain" accessibilityIgnoresInvertColors />
            <Text variant="h3" className="text-center">
              {item.title}
            </Text>
            <Text className="text-center text-base text-muted-foreground">{item.description}</Text>
          </View>
        )}
      />

      <View
        className="flex-row justify-center gap-2 py-6"
        accessible
        accessibilityLabel={t('tutorial.step', { current: index + 1, total: STEP_KEYS.length })}>
        {steps.map((step, stepIndex) => (
          <View
            key={step.key}
            className={cn('h-2 rounded-full', stepIndex === index ? 'w-6 bg-primary' : 'w-2 bg-muted-foreground/30')}
          />
        ))}
      </View>

      <View className="px-6 pb-6">
        <Button size="lg" onPress={handleNext}>
          <Text>{isLast ? t('tutorial.start') : t('tutorial.next')}</Text>
        </Button>
      </View>
    </SafeAreaView>
  );
}

/** First-use tutorial: full screen over the tabs, once per user on this device, or again from the profile. */
export function Tutorial() {
  const token = useAuthStore((state) => state.token);
  const userId = useAuthStore((state) => state.userId);
  const isOpen = useTutorialStore((state) => state.isOpen);
  const openTutorial = useTutorialStore((state) => state.openTutorial);
  const closeTutorial = useTutorialStore((state) => state.closeTutorial);
  const isVisible = isOpen && token !== null;

  useEffect(() => {
    if (!token || !userId) {
      // A session that ends with the tutorial open must not carry it over to the next login.
      closeTutorial();
      return;
    }
    if (!hasSeenTutorial(userId)) {
      openTutorial();
    }
  }, [token, userId, openTutorial, closeTutorial]);

  const handleFinish = useCallback(() => {
    if (userId) markTutorialSeen(userId);
    closeTutorial();
  }, [userId, closeTutorial]);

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
      <TutorialPager onFinish={handleFinish} />
    </View>
  );
}
