// ChargeList imports UI components that Jest does not transform (rn-primitives ships JSX): only the pure helpers are under test.
jest.mock('@/components/ErrorState', () => ({ ErrorState: () => null }));
jest.mock('@/components/ui/button', () => ({ Button: () => null }));
jest.mock('@/components/ui/card', () => ({ Card: () => null, CardContent: () => null }));
jest.mock('@/components/ui/text', () => ({ Text: () => null }));

import { getQuickApproval, isNewCategorySuggestion } from '../ChargeList';
import type { Charge } from '@/types/entities/charge';

function makeCharge(overrides: Partial<Charge> = {}): Charge {
  return {
    chargeId: 1,
    documentId: 10,
    source: 'Upload',
    issuer: 'Energia SA',
    description: 'Conta de luz',
    amount: 120.5,
    dueDate: '2026-12-20T00:00:00',
    barcode: null,
    suggestedCategoryId: 2,
    suggestedNewCategoryName: null,
    possibleDuplicateTransactionId: null,
    extractionSource: 'Document',
    possibleDuplicateChargeId: null,
    status: 'PendingReview',
    transactionId: null,
    createdAt: '2026-11-10T12:00:00',
    ...overrides,
  } as Charge;
}

const categories = new Map<number, string>([[2, 'Moradia']]);

describe('getQuickApproval', () => {
  it('sends the converted amount in the user currency when there is one', () => {
    const result = getQuickApproval(
      makeCharge({ amount: 20, currency: 'USD', convertedAmount: 110.4, userCurrency: 'BRL' }),
      categories
    );
    expect(result).toMatchObject({ amount: 110.4, currency: 'BRL' });
  });

  it('sends the bill amount in the bill currency when there is no conversion', () => {
    expect(getQuickApproval(makeCharge({ amount: 20, currency: 'USD' }), categories)).toMatchObject({
      amount: 20,
      currency: 'USD',
    });
  });

  it('approves with an existing suggested category and sends categoryId', () => {
    expect(getQuickApproval(makeCharge(), categories)).toEqual({
      description: 'Conta de luz',
      amount: 120.5,
      currency: 'BRL',
      dueDate: '2026-12-20',
      categoryId: 2,
    });
  });

  it('approves with a new category suggestion and sends newCategoryName, never categoryId', () => {
    const result = getQuickApproval(
      makeCharge({ suggestedCategoryId: null, suggestedNewCategoryName: '  Pets  ' }),
      categories
    );

    expect(result).toEqual({
      description: 'Conta de luz',
      amount: 120.5,
      currency: 'BRL',
      dueDate: '2026-12-20',
      newCategoryName: 'Pets',
    });
    expect(result).not.toHaveProperty('categoryId');
  });

  it('no longer blocks on a recorded duplicate warning', () => {
    expect(
      getQuickApproval(makeCharge({ possibleDuplicateTransactionId: 5, possibleDuplicateChargeId: 6 }), categories)
    ).not.toBeNull();
  });

  it('falls back to the issuer when there is no description', () => {
    expect(getQuickApproval(makeCharge({ description: null }), categories)?.description).toBe('Energia SA');
  });

  it.each([
    ['no description and no issuer', { description: null, issuer: null }],
    ['blank description and issuer', { description: '  ', issuer: ' ' }],
    ['no amount', { amount: null }],
    ['zero amount', { amount: 0 }],
    ['no due date', { dueDate: null }],
    ['no suggestion at all', { suggestedCategoryId: null, suggestedNewCategoryName: null }],
    ['a blank new category name', { suggestedCategoryId: null, suggestedNewCategoryName: '   ' }],
    ['a suggested id that is not an expense category of the user', { suggestedCategoryId: 99 }],
  ] as [string, Partial<Charge>][])('blocks with %s', (_label, overrides) => {
    expect(getQuickApproval(makeCharge(overrides), categories)).toBeNull();
  });
});

describe('isNewCategorySuggestion', () => {
  it('is true only without an id and with a non-blank new name', () => {
    expect(isNewCategorySuggestion(makeCharge({ suggestedCategoryId: null, suggestedNewCategoryName: 'Pets' }))).toBe(true);
    expect(isNewCategorySuggestion(makeCharge({ suggestedCategoryId: 2, suggestedNewCategoryName: null }))).toBe(false);
    expect(isNewCategorySuggestion(makeCharge({ suggestedCategoryId: null, suggestedNewCategoryName: ' ' }))).toBe(false);
    expect(isNewCategorySuggestion(makeCharge({ suggestedCategoryId: null, suggestedNewCategoryName: null }))).toBe(false);
  });
});
