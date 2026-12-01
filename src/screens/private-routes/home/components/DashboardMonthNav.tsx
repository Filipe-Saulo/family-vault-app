import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

interface DashboardMonthNavProps {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  isNextDisabled?: boolean;
}

export function DashboardMonthNav({ label, onPrevious, onNext, isNextDisabled }: DashboardMonthNavProps) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center justify-between">
      <Button
        variant="ghost"
        size="icon"
        accessibilityRole="button"
        accessibilityLabel={t('home.previousMonth')}
        onPress={onPrevious}>
        <Icon as={ChevronLeft} />
      </Button>
      <Text className="text-base font-medium">{label}</Text>
      <Button
        variant="ghost"
        size="icon"
        accessibilityRole="button"
        accessibilityLabel={t('home.nextMonth')}
        onPress={onNext}
        disabled={isNextDisabled}>
        <Icon as={ChevronRight} />
      </Button>
    </View>
  );
}
