import { describe, expect, it } from 'vitest';
import { BallCaller, type Phrase } from '../../src/application/ball-caller';
import { FakeSpeaker, MemoryVoicePreference } from '../support/fakes';

const ball = (number: number): Phrase => ({ text: String(number), lang: 'es-ES', ball: true });
const say = (text: string): Phrase => ({ text, lang: 'es-ES' });
const ON = say('Voz activada.');

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('BallCaller', () => {
  it('starts in the state given by the device and the saved preference', () => {
    expect(new BallCaller(new FakeSpeaker(false), new MemoryVoicePreference()).state.current).toBe('unavailable');
    expect(new BallCaller(new FakeSpeaker(), new MemoryVoicePreference(false)).state.current).toBe('off');
    expect(new BallCaller(new FakeSpeaker(true, false), new MemoryVoicePreference()).state.current).toBe('needsActivation');
    expect(new BallCaller(new FakeSpeaker(), new MemoryVoicePreference()).state.current).toBe('on');
  });

  it('speaks the phrases one after the other, in order', async () => {
    const speaker = new FakeSpeaker(true, true, true);
    const caller = new BallCaller(speaker, new MemoryVoicePreference());

    caller.call([ball(8), say('Ana canta línea')]);
    await settle();
    expect(speaker.spoken.map((entry) => entry.text)).toEqual(['8']);

    speaker.finishSpeaking();
    await settle();
    expect(speaker.spoken.map((entry) => entry.text)).toEqual(['8', 'Ana canta línea']);
  });

  it('drops balls still waiting when a newer ball comes, but keeps the other phrases', async () => {
    const speaker = new FakeSpeaker(true, true, true);
    const caller = new BallCaller(speaker, new MemoryVoicePreference());

    caller.call([ball(1)]);
    caller.call([ball(2), say('Leo canta bingo')]);
    caller.call([ball(3)]);
    await settle();
    for (let index = 0; index < 3; index += 1) {
      speaker.finishSpeaking();
      await settle();
    }

    expect(speaker.spoken.map((entry) => entry.text)).toEqual(['1', 'Leo canta bingo', '3']);
  });

  it('stops at once and forgets the queue when muted, and remembers it', async () => {
    const speaker = new FakeSpeaker(true, true, true);
    const preference = new MemoryVoicePreference();
    const caller = new BallCaller(speaker, preference);

    caller.call([ball(1), say('Ana canta línea')]);
    await settle();
    caller.turnOff();
    speaker.finishSpeaking();
    await settle();
    caller.call([ball(2)]);
    await settle();

    expect(caller.state.current).toBe('off');
    expect(preference.on).toBe(false);
    expect(speaker.cancelled).toBe(1);
    expect(speaker.spoken.map((entry) => entry.text)).toEqual(['1']);
  });

  it('turns on with a confirmation phrase after the person taps', async () => {
    const speaker = new FakeSpeaker(true, false);
    const preference = new MemoryVoicePreference();
    const caller = new BallCaller(speaker, preference);
    caller.call([ball(1)]);

    caller.turnOn(ON);
    await settle();

    expect(caller.state.current).toBe('on');
    expect(preference.on).toBe(true);
    expect(speaker.spoken.map((entry) => entry.text)).toEqual(['Voz activada.']);
  });

  it('does nothing on a device without speech', () => {
    const speaker = new FakeSpeaker(false);
    const preference = new MemoryVoicePreference();
    const caller = new BallCaller(speaker, preference);

    caller.turnOn(ON);
    caller.turnOff();
    caller.call([ball(1)]);

    expect(caller.state.current).toBe('unavailable');
    expect(preference.on).toBe(true);
    expect(speaker.spoken).toEqual([]);
  });
});
