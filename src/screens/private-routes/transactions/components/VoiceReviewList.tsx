import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { itemCardText, type InterpretedItem } from '@/services/assistant/voice-item';
import { PurposeCode } from '@/types/enums/purpose-code';

export interface VoiceCard {
  key: number;
  item: InterpretedItem;
  status: 'pending' | 'saving' | 'saved';
  error?: string;
  // Category created on a first save attempt; reused if the transaction itself failed.
  createdCategoryId?: number;
}

interface VoiceReviewListProps {
  cards: VoiceCard[];
  unrecognized: string | null;
  currency: string;
  categoryNameOf: (categoryId: number) => string | undefined;
  onSave: (card: VoiceCard) => void;
  onEdit: (card: VoiceCard) => void;
  onDiscard: (card: VoiceCard) => void;
}

export function VoiceReviewList({
  cards,
  unrecognized,
  currency,
  categoryNameOf,
  onSave,
  onEdit,
  onDiscard,
}: VoiceReviewListProps) {
  const { t } = useTranslation();

  return (
    <ScrollView contentContainerClassName="gap-3 pb-6">
      <Text variant="muted" className="text-sm">
        {t('voice.review.intro')}
      </Text>
      {unrecognized ? (
        <Text className="text-sm text-error" accessibilityRole="alert">
          {t('voice.review.unrecognized', { text: unrecognized })}
        </Text>
      ) : null}
      {cards.length === 0 && <Text variant="muted">{t('voice.review.empty')}</Text>}
      {cards.map((card) => {
        const { item } = card;
        const categoryId = card.createdCategoryId ?? item.categoryId;
        const text = itemCardText(item, currency, categoryId ? categoryNameOf(categoryId) : undefined);
        const isIncome = item.transactionTypeCode === PurposeCode.Income;
        const saved = card.status === 'saved';
        const saving = card.status === 'saving';

        return (
          <Card key={card.key}>
            <CardContent className="gap-2">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Text className="font-medium">{text.description}</Text>
                  <Text variant="muted" className="text-xs">
                    {text.typeLabel}
                    {item.kind === 'Recurring' ? ` · ${t('voice.recurringBadge')}` : ''}
                  </Text>
                  <Text variant="muted" className="text-xs">
                    {text.category}
                  </Text>
                  <Text variant="muted" className="text-xs">
                    {text.when}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className={isIncome ? 'font-medium text-success' : 'font-medium text-error'}>
                    {isIncome ? '+' : '-'} {text.amount}
                  </Text>
                  {text.converted ? (
                    <Text variant="muted" className="text-xs">
                      {text.converted}
                    </Text>
                  ) : null}
                </View>
              </View>
              {card.error ? (
                <Text className="text-sm text-error" accessibilityRole="alert">
                  {card.error}
                </Text>
              ) : null}
              {saved ? (
                <Text className="text-sm font-medium text-success">{t('voice.review.saved')}</Text>
              ) : (
                <View className="flex-row flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    accessibilityRole="button"
                    accessibilityLabel={t('voice.review.discardA11y', { name: item.description })}
                    onPress={() => onDiscard(card)}>
                    <Text>{t('voice.review.discard')}</Text>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    accessibilityRole="button"
                    accessibilityLabel={t('voice.review.editA11y', { name: item.description })}
                    onPress={() => onEdit(card)}>
                    <Text>{t('common.edit')}</Text>
                  </Button>
                  <Button
                    size="sm"
                    disabled={saving}
                    accessibilityRole="button"
                    accessibilityLabel={t('voice.review.saveA11y', { name: item.description })}
                    onPress={() => onSave(card)}>
                    <Text>{saving ? t('common.saving') : t('common.save')}</Text>
                  </Button>
                </View>
              )}
            </CardContent>
          </Card>
        );
      })}
    </ScrollView>
  );
}
