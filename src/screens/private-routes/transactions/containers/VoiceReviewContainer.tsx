import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { DEFAULT_CURRENCY } from '@/lib/format';
import type { TransactionsStackRoutes } from '@/navigation/private-routes/transactions-stack/transactionsRoutes';
import {
  canReplaceExisting,
  itemToCategoryPayload,
  itemToFormPrefill,
  itemToRecurringPayload,
  itemToReplacePayload,
  itemToTransactionPayload,
  type InterpretedItem,
} from '@/services/assistant/voice-item';
import { useCategoriesLookup } from '@/services/category/lookup-categories-service';
import { useCreateCategory } from '@/services/category/create-category-service';
import { useCategoryPurposes } from '@/services/category-purpose/list-category-purposes-service';
import { useCreateRecurringTransaction } from '@/services/recurring-transaction/create-recurring-transaction-service';
import { useReplaceRecurringTransaction } from '@/services/recurring-transaction/replace-recurring-transaction-service';
import { useCreateTransaction } from '@/services/transaction/create-transaction-service';
import { useTransactionTypes } from '@/services/transaction-type/list-transaction-types-service';
import { useMe } from '@/services/user/get-me-service';
import { useAuthStore } from '@/store/authStore';

import { VoiceReviewList, type VoiceCard } from '../components/VoiceReviewList';

interface VoiceReviewContainerProps {
  items: InterpretedItem[];
  unrecognized: string | null;
}

export function VoiceReviewContainer({ items, unrecognized }: VoiceReviewContainerProps) {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<TransactionsStackRoutes>>();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.userId);
  // Frozen when the screen gets the currency: cards already saved must not change symbol if the user switches it later.
  const { data: me } = useMe();
  const [reviewCurrency, setReviewCurrency] = useState<string | undefined>(me?.currency || undefined);
  if (!reviewCurrency && me?.currency) setReviewCurrency(me.currency);
  const currency = reviewCurrency || DEFAULT_CURRENCY;

  const { data: categories } = useCategoriesLookup();
  const { data: purposes } = useCategoryPurposes(true);
  const { data: transactionTypes } = useTransactionTypes(true);
  const { mutateAsync: createCategory } = useCreateCategory();
  const { mutateAsync: createTransaction } = useCreateTransaction();
  const { mutateAsync: createRecurring } = useCreateRecurringTransaction();
  const { mutateAsync: replaceRecurring } = useReplaceRecurringTransaction();

  const [cards, setCards] = useState<VoiceCard[]>(() =>
    items.map((item, index) => ({
      key: index,
      item,
      status: 'pending' as const,
      startDate: item.kind === 'Recurring' ? (item.startDate ?? undefined) : undefined,
      endDate: item.kind === 'Recurring' ? (item.endDate ?? undefined) : undefined,
      // Pre-filled with the spoken start; used only when the user picks "update".
      effectiveDate: item.kind === 'Recurring' ? (item.startDate ?? undefined) : undefined,
    }))
  );

  // Synchronous guards: the button only disables after the 'saving' render, so a double tap would save twice.
  const savingKeys = useRef(new Set<number>());
  // New categories created in this review, by name and type: two cards with the same new name share one category.
  const createdCategories = useRef(new Map<string, number>());
  const newCategoryKey = (item: InterpretedItem) =>
    `${(item.newCategoryName ?? '').trim().toLowerCase()}|${item.transactionTypeCode}`;

  const patchCard = (key: number, patch: Partial<VoiceCard>) =>
    setCards((current) => current.map((card) => (card.key === key ? { ...card, ...patch } : card)));
  const removeCard = (key: number) => setCards((current) => current.filter((card) => card.key !== key));

  const save = async (card: VoiceCard) => {
    if (savingKeys.current.has(card.key)) return;
    savingKeys.current.add(card.key);
    const { item } = card;
    patchCard(card.key, { status: 'saving', error: undefined });
    try {
      if (card.mode === 'update' && canReplaceExisting(item) && item.existingRecurring) {
        const payload = itemToReplacePayload(item, card.effectiveDate);
        if (!payload) throw new Error(t('voice.errors.saveFailed'));
        const result = await replaceRecurring({
          recurringTransactionId: item.existingRecurring.recurringTransactionId,
          payload,
        });
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['recurringTransactions'] });
        queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
        patchCard(card.key, {
          status: 'saved',
          savedMessage: t(result.correctedCount === 1 ? 'voice.review.replacedOne' : 'voice.review.replacedOther', {
            count: result.correctedCount,
          }),
        });
        return;
      }
      let categoryId =
        card.createdCategoryId ?? item.categoryId ?? createdCategories.current.get(newCategoryKey(item)) ?? undefined;
      if (!categoryId) {
        const categoryPayload = itemToCategoryPayload(item, purposes ?? []);
        if (!categoryPayload) throw new Error(t('voice.errors.needCategory'));
        // Kept on the card: a retry after a failed save must not create the category twice.
        categoryId = (await createCategory(categoryPayload)).categoryId;
        createdCategories.current.set(newCategoryKey(item), categoryId);
        patchCard(card.key, { createdCategoryId: categoryId });
        queryClient.invalidateQueries({ queryKey: ['categories'] });
      }

      if (item.kind === 'Recurring') {
        const payload = itemToRecurringPayload(item, categoryId, transactionTypes ?? [], userId, {
          startDate: card.startDate,
          endDate: card.endDate,
        });
        if (!payload) throw new Error(t('voice.errors.saveFailed'));
        await createRecurring(payload);
      } else {
        const payload = itemToTransactionPayload(item, categoryId, transactionTypes ?? [], userId);
        if (!payload) throw new Error(t('voice.errors.saveFailed'));
        await createTransaction(payload);
      }
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['recurringTransactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
      patchCard(card.key, { status: 'saved' });
    } catch (error) {
      // The API message comes through (the demo answers 403 on save).
      patchCard(card.key, {
        status: 'pending',
        error: error instanceof Error && error.message ? error.message : t('voice.errors.saveFailed'),
      });
    } finally {
      savingKeys.current.delete(card.key);
    }
  };

  // Editing moves the entry to the form (the card leaves, so it cannot be saved twice).
  const edit = (card: VoiceCard) => {
    navigation.navigate('transactionForm', {
      prefill: itemToFormPrefill(
        { ...card.item, startDate: card.startDate, endDate: card.endDate },
        transactionTypes ?? [],
        card.createdCategoryId ?? createdCategories.current.get(newCategoryKey(card.item))
      ),
      repeatMonthly: card.item.kind === 'Recurring',
    });
    removeCard(card.key);
  };

  return (
    <VoiceReviewList
      cards={cards}
      unrecognized={unrecognized}
      currency={currency}
      categoryNameOf={(categoryId) => categories?.find((c) => c.categoryId === categoryId)?.description}
      onSave={save}
      onEdit={edit}
      onDiscard={(card) => removeCard(card.key)}
      onChangeDates={(card, dates) => patchCard(card.key, dates)}
      onChangeMode={(card, mode) => patchCard(card.key, { mode, error: undefined })}
      onChangeEffectiveDate={(card, effectiveDate) => patchCard(card.key, { effectiveDate })}
    />
  );
}
