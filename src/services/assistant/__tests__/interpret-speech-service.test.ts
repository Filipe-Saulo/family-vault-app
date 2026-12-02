import MockAdapter from 'axios-mock-adapter';

import { api } from '@/api/api';
import { t } from '@/i18n';
import { interpretSpeech } from '../interpret-speech-service';

let mock: MockAdapter;

beforeEach(() => {
  mock = new MockAdapter(api);
});

afterEach(() => mock.restore());

const item = {
  kind: 'Transaction',
  transactionTypeCode: 1,
  amount: 50,
  description: 'Mercado',
  categoryId: 3,
  date: '2026-12-01',
};

describe('interpretSpeech', () => {
  it('POSTs the text and returns items and unrecognized (bare body)', async () => {
    mock.onPost('/assistant/interpret', { text: 'gastei 50 no mercado' }).reply(200, {
      items: [item],
      unrecognized: 'blablabla',
    });

    await expect(interpretSpeech('gastei 50 no mercado')).resolves.toEqual({
      items: [item],
      unrecognized: 'blablabla',
    });
  });

  it('also accepts the usual { message, data } envelope and fills a missing unrecognized with null', async () => {
    mock.onPost('/assistant/interpret').reply(200, { message: 'ok', data: { items: [item] } });

    await expect(interpretSpeech('x')).resolves.toEqual({ items: [item], unrecognized: null });
  });

  it('maps 429 to the daily-limit message', async () => {
    mock.onPost('/assistant/interpret').reply(429, { message: 'limit' });

    await expect(interpretSpeech('x')).rejects.toThrow(t('voice.errors.limit'));
  });

  it('maps 503 to the unavailable message', async () => {
    mock.onPost('/assistant/interpret').reply(503);

    await expect(interpretSpeech('x')).rejects.toThrow(t('voice.errors.unavailable'));
  });

  it('keeps the API message on 400', async () => {
    mock.onPost('/assistant/interpret').reply(400, { message: 'Texto vazio' });

    await expect(interpretSpeech('')).rejects.toThrow('Texto vazio');
  });
});
