import MockAdapter from 'axios-mock-adapter';

import { api } from '@/api/api';
import { confirmChargeRequestSchema } from '@/schemas/services/charge/confirm-charge-request-schema';
import { checkChargeDuplicates } from '../check-charge-duplicates-service';

let mock: MockAdapter;

beforeEach(() => {
  mock = new MockAdapter(api);
});

afterEach(() => mock.restore());

describe('checkChargeDuplicates', () => {
  it('GETs the duplicate-check route and returns the matches', async () => {
    const matches = [{ kind: 'Transaction', id: 7, description: 'Luz', amount: 120.5, date: '2026-12-05T00:00:00' }];
    mock.onGet('/charge/42/duplicate-check').reply(200, { message: 'ok', data: { matches } });

    await expect(checkChargeDuplicates(42)).resolves.toEqual({ matches });
  });

  it('rejects when the API answers an error', async () => {
    mock.onGet('/charge/42/duplicate-check').reply(404, { message: 'nope' });

    await expect(checkChargeDuplicates(42)).rejects.toBeDefined();
  });
});

describe('confirmChargeRequestSchema', () => {
  const base = { description: 'Luz', amount: 10, dueDate: '2026-12-20' };

  it('accepts exactly categoryId or exactly newCategoryName', () => {
    expect(confirmChargeRequestSchema.safeParse({ ...base, categoryId: 2 }).success).toBe(true);
    expect(confirmChargeRequestSchema.safeParse({ ...base, newCategoryName: 'Pets' }).success).toBe(true);
  });

  it('rejects both and neither', () => {
    expect(confirmChargeRequestSchema.safeParse({ ...base, categoryId: 2, newCategoryName: 'Pets' }).success).toBe(false);
    expect(confirmChargeRequestSchema.safeParse(base).success).toBe(false);
  });

  it('rejects a blank new category name', () => {
    expect(confirmChargeRequestSchema.safeParse({ ...base, newCategoryName: '   ' }).success).toBe(false);
  });
});
