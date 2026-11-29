// What players can set, with the defaults. Saved by the SDK under its own namespaced key, so nothing collides with
// the game's options or with Queue Strain's; a setting added later simply starts at its default.

import { createSettings } from '@oss-idle/addon-sdk';

export type AccentId = 'cold' | 'warming' | 'peak' | 'pushing' | 'fatigued' | 'stage' | 'osu' | 'custom';
export type ClickOutside = 'close' | 'through' | 'nothing';
export type EscEditing = 'addon' | 'both';
export type StrainDisplay = 'gauge' | 'bar';
export type Proportions = 'even' | 'balanced' | 'scale';
export type CloseAnimation = 'fade' | 'blackhole' | 'explode' | 'burn' | 'paper' | 'freeze' | 'wind' | 'melt' | 'pop' | 'random';
export type RateUnit = 'h' | 'm' | 's';
export type XpView = 'skill' | 'map';

export type Settings = {
	lookAhead: number,
	runsPerPlay: number,
	rescanOnChange: boolean,
	strainDisplay: StrainDisplay,
	/** The XP page's rates: per hour, minute or second. */
	rateUnit: RateUnit,
	xpView: XpView,
	proportions: Proportions,
	accent: AccentId,
	customAccent: string,
	animations: boolean,
	/** Which animations, with Animations on: cards coming in, charts drawing in, numbers counting up, buttons giving under a click. */
	animPages: boolean,
	animCharts: boolean,
	animNumbers: boolean,
	animControls: boolean,
	/** How the window closes: a quick fade, or pulled into a black hole with sparks. */
	closeAnimation: CloseAnimation,
	/** Each map's background, blurred and dimmed, behind its row in Queue Forecast. */
	mapBackgrounds: boolean,
	/** XP numbers in their tier's colour (fire from 10M). */
	xpColors: boolean,
	/** The stage you're in as weather behind the gauge or the bar (snow when Cold, embers when Pushing, ...). */
	/** Sounds: on or off, how loud (%), and which: the window's buttons, switches and tabs, and the scan starting, done or failing. */
	sounds: boolean,
	soundVolume: number,
	soundClicks: boolean,
	soundScan: boolean,
	/** Suggest: what counts (the skills picked, none: all XP), and which coolers it picks (most XP while cooling, or fastest). */
	suggestGoals: string[],
	suggestCoolers: 'xp' | 'max',
	/** What Suggest builds: the best queue, or one that cools down / warms up into Peak soonest. */
	suggestMode: 'best' | 'cool' | 'heat',
	/** Levels: follow the upgrade routes from Gemini's level up sim (when it's installed). */
	followRoutes: boolean,
	stageEffects: boolean,
	/** Which parts of the stage effects, with Stage effects on: the particles (snow, embers, ...) and the glow (frost, heat, haze). */
	stageParticles: boolean,
	stageGlow: boolean,
	fade: boolean,
	/** How visible the window stays while faded, in %. */
	fadeOpacity: number,
	/** How close to the window (px) the mouse can be without it fading. */
	fadePadding: number,
	clickOutside: ClickOutside,
	escEditing: EscEditing,
	chatThrough: boolean,
	passModsMenu: boolean,
	passGameMenus: boolean,
	/** The newest version the player has seen in What's new. */
	seenVersion: string,
};

export const DEFAULTS: Settings = {
	lookAhead: 6,
	runsPerPlay: 2,
	rescanOnChange: true,
	strainDisplay: 'gauge',
	rateUnit: 'h',
	xpView: 'skill',
	proportions: 'even',
	accent: 'peak',
	customAccent: '#4fd1c5',
	animations: true,
	animPages: true,
	animCharts: true,
	animNumbers: true,
	animControls: true,
	closeAnimation: 'fade',
	mapBackgrounds: true,
	xpColors: true,
	sounds: true,
	soundVolume: 40,
	soundClicks: true,
	soundScan: true,
	followRoutes: true,
	suggestGoals: [],
	suggestCoolers: 'xp',
	suggestMode: 'best',
	stageEffects: true,
	stageParticles: true,
	stageGlow: true,
	fade: true,
	fadeOpacity: 20,
	fadePadding: 24,
	clickOutside: 'close',
	escEditing: 'addon',
	chatThrough: true,
	passModsMenu: true,
	passGameMenus: true,
	seenVersion: '',
};

export const LIMITS = {
	lookAhead: [1, 24],
	runsPerPlay: [1, 5],
	fadeOpacity: [10, 90],
	fadePadding: [0, 200],
	soundVolume: [0, 100],
} as const;

export const settingsStore = createSettings<Settings>('queue-helper', DEFAULTS);
