import MockAdapter from 'axios-mock-adapter';

import { api } from '@/api/api';
import { createRecurringTransaction } from '../create-recurring-transaction-service';
import { deleteRecurringTransaction } from '../delete-recurring-transaction-service';
import { listRecurringTransactions } from '../list-recurring-transactions-service';
import { replaceRecurringTransaction } from '../replace-recurring-transaction-service';
import { setRecurringTransactionPaused } from '../set-recurring-transaction-paused-service';
import { updateRecurringTransaction } from '../update-recurring-transaction-service';

let mock: MockAdapter;

beforeEach(() => {
  mock = new MockAdapter(api);
});

afterEach(() => mock.restore());

const payload = {
  categoryId: 1,
  transactionTypeId: 2,
  description: 'Salario',
  amount: 5000,
  dayRule: 'BusinessDay' as const,
  dayValue: 5,
  startDate: '2026-12-05',
};

describe('recurring transaction services', () => {
  it('lists with the page and status params', async () => {
    const page = { totalCount: 0, pageNumber: 1, pageSize: 20, items: [] };
    mock.onGet('/recurring-transaction', { params: { pageNumber: 1, pageSize: 20, status: 'Paused' } }).reply(200, {
      message: 'ok',
      data: page,
    });

    await expect(listRecurringTransactions({ pageNumber: 1, pageSize: 20, status: 'Paused' })).resolves.toEqual(page);
  });

  it('POSTs the recurrence body', async () => {
    mock.onPost('/recurring-transaction').reply((config) => {
      expect(JSON.parse(config.data)).toEqual(payload);
      return [201, { message: 'ok', data: { recurringTransactionId: 9 } }];
    });

    await expect(createRecurringTransaction(payload)).resolves.toEqual({ recurringTransactionId: 9 });
  });

  it('PUTs to the id route', async () => {
    mock.onPut('/recurring-transaction/9').reply(200, { message: 'ok', data: { recurringTransactionId: 9 } });

    await expect(updateRecurringTransaction(9, payload)).resolves.toEqual({ recurringTransactionId: 9 });
  });

  it('pauses and resumes through their own routes', async () => {
    mock.onPost('/recurring-transaction/9/pause').reply(200, { message: 'ok', data: { status: 'Paused' } });
    mock.onPost('/recurring-transaction/9/resume').reply(200, { message: 'ok', data: { status: 'Active' } });

    await expect(setRecurringTransactionPaused(9, true)).resolves.toEqual({ status: 'Paused' });
    await expect(setRecurringTransactionPaused(9, false)).resolves.toEqual({ status: 'Active' });
  });

  it('DELETEs the recurrence', async () => {
    mock.onDelete('/recurring-transaction/9').reply(204);

    await expect(deleteRecurringTransaction(9)).resolves.toBeUndefined();
  });

  it('rejects when the API answers an error (409 already paused)', async () => {
    mock.onPost('/recurring-transaction/9/pause').reply(409, { message: 'already paused' });

    await expect(setRecurringTransactionPaused(9, true)).rejects.toBeDefined();
  });

  it('POSTs the replace body and returns the result', async () => {
    const result = { ended: null, current: { recurringTransactionId: 10 }, correctedCount: 2 };
    mock.onPost('/recurring-transaction/9/replace').reply((config) => {
      expect(JSON.parse(config.data)).toEqual({ effectiveDate: '2026-12-01', amount: 5000 });
      return [200, { message: 'ok', data: result }];
    });

    await expect(replaceRecurringTransaction(9, { effectiveDate: '2026-12-01', amount: 5000 })).resolves.toEqual(result);
  });

  it('rejects when replace answers 409', async () => {
    mock.onPost('/recurring-transaction/9/replace').reply(409, { message: 'conflict' });

    await expect(replaceRecurringTransaction(9, { effectiveDate: '2026-12-01', amount: 5000 })).rejects.toBeDefined();
  });
});
