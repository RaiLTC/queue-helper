// Sounds: short, soft cues made on the spot with the Web Audio API (no audio files to bundle or load). A tick for a
// button, two tones up or down for a switch, a pluck for a tab, a swell when a scan starts, a chime when it's done,
// a low double note for an error. Nothing on hover, and only from the window's own actions, so nothing plays in a map.

import type { Settings } from '../settings.js';

export type Cue = 'click' | 'tab' | 'on' | 'off' | 'scan' | 'done' | 'error';

/** Which setting each cue follows: the window's controls, or the scan. */
const GROUP: Record<Cue, 'soundClicks' | 'soundScan'> = {
	click: 'soundClicks', tab: 'soundClicks', on: 'soundClicks', off: 'soundClicks', scan: 'soundScan', done: 'soundScan', error: 'soundScan',
};

let ctx: AudioContext | undefined;
/** The audio context, made at the first sound (always after a click, so the browser lets it play). */
const audio = (): AudioContext | undefined => {
	if (typeof AudioContext !== 'function') return undefined;
	ctx ??= new AudioContext();
	if (ctx.state === 'suspended') void ctx.resume();
	return ctx;
};

/** One note: a tone that starts at `at` seconds from now, rises in 5 ms and dies away over `len`. */
const note = (a: AudioContext, out: AudioNode, { freq, to, at = 0, len = 0.08, type = 'sine', gain = 1 }: { freq: number, to?: number, at?: number, len?: number, type?: OscillatorType, gain?: number }) => {
	const t = a.currentTime + at;
	const osc = a.createOscillator(), env = a.createGain();
	osc.type = type;
	osc.frequency.setValueAtTime(freq, t);
	if (to) osc.frequency.exponentialRampToValueAtTime(to, t + len);
	env.gain.setValueAtTime(0, t);
	env.gain.linearRampToValueAtTime(gain, t + 0.005);
	env.gain.exponentialRampToValueAtTime(0.0001, t + len);
	osc.connect(env).connect(out);
	osc.start(t);
	osc.stop(t + len + 0.02);
};

const CUES: Record<Cue, (a: AudioContext, out: AudioNode) => void> = {
	click: (a, o) => note(a, o, { freq: 1800, to: 1200, len: 0.035, type: 'triangle', gain: 0.5 }),
	tab: (a, o) => note(a, o, { freq: 660, to: 520, len: 0.09, type: 'sine', gain: 0.7 }),
	on: (a, o) => { note(a, o, { freq: 740, len: 0.05, gain: 0.55 }); note(a, o, { freq: 988, at: 0.045, len: 0.07, gain: 0.55 }); },
	off: (a, o) => { note(a, o, { freq: 988, len: 0.05, gain: 0.5 }); note(a, o, { freq: 740, at: 0.045, len: 0.07, gain: 0.5 }); },
	scan: (a, o) => note(a, o, { freq: 320, to: 760, len: 0.22, type: 'sine', gain: 0.5 }),
	done: (a, o) => { note(a, o, { freq: 1047, len: 0.25, gain: 0.55 }); note(a, o, { freq: 1319, at: 0.09, len: 0.4, gain: 0.5 }); },
	error: (a, o) => { note(a, o, { freq: 220, len: 0.12, type: 'triangle', gain: 0.7 }); note(a, o, { freq: 196, at: 0.13, len: 0.16, type: 'triangle', gain: 0.7 }); },
};

/** Plays a cue, if sounds and its group are on: at the volume set (0-100), kept quiet overall. */
export const play = (cue: Cue, s: Settings): void => {
	if (!s.sounds || !s[GROUP[cue]] || s.soundVolume <= 0) return;
	try {
		const a = audio();
		if (!a) return;
		const out = a.createGain();
		// quiet even at 100%: the game's own music and hitsounds come first
		out.gain.value = (s.soundVolume / 100) * 0.18;
		out.connect(a.destination);
		CUES[cue](a, out);
	} catch {
		// no sound is better than a broken window
	}
};

/** The cue for a click inside the window, from what was clicked: a switch (on or off), a tab, or any other button. */
export const cueFor = (target: EventTarget | null): Cue | null => {
	const el = target instanceof Element ? target.closest('button, [role="tab"], [role="switch"], [role="radio"]') : null;
	if (!el || (el as HTMLButtonElement).disabled) return null;
	// the Scan button sounds when the scan starts (QueueHelper.tsx), not as a plain click
	if (el.classList.contains('btn') && !el.classList.contains('btn-stop')) return null;
	if (el.getAttribute('role') === 'switch') return el.getAttribute('aria-checked') === 'true' ? 'off' : 'on';
	if (el.getAttribute('role') === 'tab') return 'tab';
	return 'click';
};
