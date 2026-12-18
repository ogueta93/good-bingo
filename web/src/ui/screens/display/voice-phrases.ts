import type { Phrase } from '../../../application/ball-caller';
import type { Callout } from '../../../domain/callouts';
import { m } from '../../../paraglide/messages';
import type { Locale } from '../../../paraglide/runtime';

const SPEECH_LANGS: Record<Locale, string> = { es: 'es-ES', en: 'en-GB' };

export function speechLang(locale: Locale): string {
  return SPEECH_LANGS[locale];
}

export function phraseOf(callout: Callout, locale: Locale): Phrase {
  const lang = speechLang(locale);
  const options = { locale };
  switch (callout.kind) {
    case 'ball': {
      const digits = String(callout.number).split('');
      const text =
        digits.length > 1 ? m.call_ball({ number: callout.number, digits: digits.join(', ') }, options) : String(callout.number);
      return { text, lang, ball: true };
    }
    case 'claim':
      return {
        text:
          callout.figure === 'line'
            ? m.call_claim_line({ nickname: callout.nickname }, options)
            : m.call_claim_bingo({ nickname: callout.nickname }, options),
        lang,
      };
    case 'rejected':
      return {
        text:
          callout.figure === 'line'
            ? m.call_rejected_line({ nickname: callout.nickname }, options)
            : m.call_rejected_bingo({ nickname: callout.nickname }, options),
        lang,
      };
    case 'won': {
      const names = new Intl.ListFormat(locale, { type: 'conjunction' }).format(callout.nicknames);
      return {
        text: callout.figure === 'line' ? m.call_won_line({ names }, options) : m.call_won_bingo({ names }, options),
        lang,
      };
    }
  }
}
