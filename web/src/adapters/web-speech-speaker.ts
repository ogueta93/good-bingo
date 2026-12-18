import type { Speaker } from '../application/ports';

const MIN_UTTERANCE_MS = 3000;
const MS_PER_CHARACTER = 150;

interface ActivationNavigator {
  readonly userActivation?: { readonly hasBeenActive: boolean };
}

export class WebSpeechSpeaker implements Speaker {
  constructor(
    private readonly synthesis: SpeechSynthesis | undefined,
    private readonly navigator: ActivationNavigator,
  ) {}

  get available(): boolean {
    return this.synthesis !== undefined && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  needsActivation(): boolean {
    return !(this.navigator.userActivation?.hasBeenActive ?? false);
  }

  speak(text: string, lang: string): Promise<void> {
    const synthesis = this.synthesis;
    if (!synthesis) return Promise.resolve();
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      const language = lang.split('-')[0] ?? lang;
      const voice =
        synthesis.getVoices().find((candidate) => candidate.lang === lang) ??
        synthesis.getVoices().find((candidate) => candidate.lang.startsWith(language));
      if (voice) utterance.voice = voice;
      const fallback = setTimeout(resolve, Math.max(MIN_UTTERANCE_MS, text.length * MS_PER_CHARACTER));
      const done = () => {
        clearTimeout(fallback);
        resolve();
      };
      utterance.onend = done;
      utterance.onerror = done;
      synthesis.speak(utterance);
    });
  }

  cancel(): void {
    this.synthesis?.cancel();
  }
}
