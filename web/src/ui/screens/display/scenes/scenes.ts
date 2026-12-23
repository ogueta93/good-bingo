import type { Component } from 'svelte';
import type { SceneId } from '../../../../domain/special-numbers';
import AscensionScene from './AscensionScene.svelte';
import ChristmasScene from './ChristmasScene.svelte';
import EitherWayUpScene from './EitherWayUpScene.svelte';
import GrandpaScene from './GrandpaScene.svelte';
import PrettyGirlScene from './PrettyGirlScene.svelte';
import TwoDucksScene from './TwoDucksScene.svelte';
import TwoLadiesScene from './TwoLadiesScene.svelte';

export const SCENES: Partial<Record<SceneId, Component>> = {
  'two-ducks': TwoDucksScene,
  grandpa: GrandpaScene,
  christmas: ChristmasScene,
  'either-way-up': EitherWayUpScene,
  'two-ladies': TwoLadiesScene,
  'pretty-girl': PrettyGirlScene,
  ascension: AscensionScene,
};
