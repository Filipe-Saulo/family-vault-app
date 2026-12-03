import { speechLanguages } from '../speech-languages';

describe('speechLanguages', () => {
  it('offers the app language and English when the app is not in English', () => {
    expect(speechLanguages('pt-BR', ['en-US'])).toEqual([
      { tag: 'pt-BR', name: 'Português' },
      { tag: 'en-US', name: 'English' },
    ]);
  });

  it('uses the first non-English phone language when the app is in English', () => {
    expect(speechLanguages('en', ['en-US', 'pt-BR', 'es-ES']).map((language) => language.tag)).toEqual(['pt-BR', 'en-US']);
  });

  it('offers only English when nothing else is set', () => {
    expect(speechLanguages('en', ['en-US', 'en-GB'])).toEqual([{ tag: 'en-US', name: 'English' }]);
  });

  it('falls back to the tag for a language without a known name', () => {
    expect(speechLanguages('en', ['ja-JP'])[0]).toEqual({ tag: 'ja-JP', name: 'ja-JP' });
  });
});
