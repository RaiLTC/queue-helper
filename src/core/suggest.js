// Suggest: builds a better queue, step by step (STEPS). It ranks maps by their XP a second with the cooldown they
// force counted in ("paired": a heater's minute also pays for the cooler minutes that bring the strain back), picks
// coolers (the most XP while cooling, or the fastest cooldown), builds a queue from the best, starts it the way the
// strain now needs (heaters first when Cold, coolers first past Peak), tries every repeat count for every map, then
// the order, and checks the winner with real simulator answers. The judge is always the whole forecast: the XP the
// queue gives over the look-ahead, strain and all (the simulator's XP already has the fatigue cut in it).
//
// Speed: the search forecasts with stored answers where it has them (quick mode borrows the nearest one), and only
// the last step asks the simulator for every play.

import { SKILLS, historyMaps, libraryMaps, num } from './game.js';
import { forecast, knownMaps, ownerOf, saveCache } from './forecast.js';
import { gainsOf, prepareScan } from './scan.js';
import { BAR_ZONES, stageOf } from './rules/fatigue.js';

/** The steps, in order, as the progress bar shows them. */
export const STEPS = ['read', 'now', 'rank', 'coolers', 'build', 'repeats', 'order', 'exact'];
/** Repeats tried for each map: 0 (dropped) up to this. */
const MAX_REPEAT = 4;
/** Top performers taken from the whole map catalog (split between the goals). */
const LIBRARY_MAPS = 10;
/** Maps in a built queue besides its coolers. */
const BUILD_MAPS = 4;
/** Passes over the repeats (each map's best count changes the strain the others play at). */
const REPEAT_PASSES = 3;

/**
 * @typedef {{ beatmapId: number, title: string, lockedRate?: number, lockedMods?: string[], repeat: number, lengthSec?: number }} Entry
 * @typedef {{ entry: Entry, rate: number, heat: number, paired: number, role: 'heater' | 'steady' | 'cooler', from: 'queue' | 'history' | 'library' }} Ranked
 * @typedef {{ entries: Entry[], score: number, xp: number, samples: any[], peakAt: number, xpToPeak: number }} Tried
 *   `peakAt`: seconds until the strain is in Peak (0: it is, Infinity: never in the look-ahead); `xpToPeak`: the goal's XP till then
 * @typedef {{ hours: number, knots: number[], now: { t: number, minutes: number, bar: number, stage: string } }} StrainSetup  what the gauge and graph need
 * @typedef {{ base: Tried, best: Tried, ranked: Ranked[], coolers: Ranked[], row: any, tried: number, strain: StrainSetup }} Suggestion
 */

/**
 * Finds a better queue.
 * @param {{ api: any, hours: number, runs: number, characterId?: number, goals: string[], coolers: 'xp' | 'max', mode: 'best' | 'cool' | 'heat',
 *   signal: AbortSignal, onStep: (s: { step: number, frac: number, text?: string }) => void }} o
 *   `goals`: the skills whose XP counts (none: all XP). `mode`: 'best' (the most XP over the look-ahead), or 'cool' /
 *   'heat' (into Peak from above / below as fast as it can, then the most XP on the way)
 * @returns {Promise<Suggestion>}
 */
export async function runSuggest({ api, hours, runs, characterId = 0, goals, coolers, mode = 'best', signal, onStep }) {
	const at = (step, frac = 0, text) => onStep({ step, frac, text });
	const stop = () => { if (signal.aborted) throw new DOMException('stopped', 'AbortError'); };

	// 1. read: the character, its strain, the queue, the simulator's settings
	at(0);
	const prep = await prepareScan({ api, hours, runs, quick: true, characterId, onProgress: () => {} });
	const { row, queue, ctx } = prep;
	stop();

	// 2. now: the queue as it is, the number to beat
	at(1);
	const baseRaw = await forecast(queue, { ...ctx, quick: true }, () => {}, signal);
	const reuse = { memoryLocal: baseRaw.memoryLocal, memory: baseRaw.memory, triesFrom: baseRaw.triesFrom, calib: baseRaw.calib, medals: baseRaw.medals, recent: baseRaw.recentPlays };
	const worth = (sk) => (!goals.length || goals.includes(sk) ? 1 : 0);
	let tried = 0;
	/** A queue's forecast and score: the goal's XP over the look-ahead. */
	const evaluate = async (entries, { exact = false, span = hours } = {}) => {
		stop();
		const q = { ...queue, entries };
		const r = await forecast(q, { ...ctx, hours: span, quick: !exact, reuse }, () => {}, signal);
		const gain = await gainsOf(r, q);
		let score = 0, xp = 0, xpToPeak = 0;
		// when the strain is first in Peak: now, after some play, or never in the look-ahead
		const inPeak = (b) => b >= BAR_ZONES[0] && b < BAR_ZONES[1];
		const hit = r.samples.find((x) => inPeak(x.bar));
		const peakAt = hit ? hit.t : Infinity;
		for (const p of r.plays) for (const sk of SKILLS) {
			const g = gain(p, sk) * worth(sk);
			xp += gain(p, sk); score += g;
			if (p.end <= peakAt) xpToPeak += g;
		}
		// Cool down / Warm up: into Peak soonest (by the minute), then the most XP on the way
		if (mode !== 'best') score = (Number.isFinite(peakAt) ? -Math.ceil(peakAt / 60) : -1e6) * 1e12 + xpToPeak;
		tried++;
		return { r, entries, score, xp, samples: r.samples, peakAt, xpToPeak };
	};
	/** Whether a score gains: by 0.1% (Best queue), or at all (Cool down / Warm up: scores are minutes, then XP). */
	const better = (a, b) => (mode === 'best' ? a > b * 1.001 : a > b + 1);
	const base = await evaluate(queue.entries);
	stop();

	// 3. rank: every map once (the queue's, your best and easiest of the last week, and the top performers in the whole
	// catalog for the goals), one play of each simulated for real at the strain now: its XP a second and how it moves
	// the strain a minute; then each heater's XP a second with the cooldown it forces counted in
	at(2);
	const seen = new Set(queue.entries.map((e) => `${e.beatmapId}@${e.lockedRate ?? ''}`));
	const history = await historyMaps(row, queue.entries.map((e) => e.beatmapId), { days: 7, top: 8, easy: 4 }).catch(() => []);
	// top performers: for each goal (or all XP), the catalog's best at the queue's rate, ranked by what the simulator
	// has said at your levels where it has, else by the chart's promise for the goal
	const known = knownMaps(ownerOf(row));
	const skip = [...queue.entries, ...history].map((e) => e.beatmapId);
	const library = [];
	for (const g of goals.length ? goals : ['all']) {
		const got = await libraryMaps(row, skip, { goal: g, rate: num(ctx.rate) || 1, mods: ctx.mods, limit: Math.max(3, Math.ceil(LIBRARY_MAPS / Math.max(1, goals.length))), known }).catch(() => []);
		for (const e of got) if (!library.some((x) => x.beatmapId === e.beatmapId)) { library.push(e); skip.push(e.beatmapId); }
	}
	const pool = [
		...queue.entries.filter((e, i, all) => all.findIndex((x) => x.beatmapId === e.beatmapId && x.lockedRate === e.lockedRate) === i).map((e) => ({ e, from: 'queue' })),
		...history.filter((e) => !seen.has(`${e.beatmapId}@${e.lockedRate ?? ''}`)).map((e) => ({ e, from: 'history' })),
		...library.map((e) => ({ e, from: 'library' })),
	];
	/** @type {Ranked[]} */
	const probes = [];
	for (let i = 0; i < pool.length; i++) {
		at(2, i / pool.length, pool[i].e.title);
		const { e, from } = pool[i];
		// one play of it, at the strain now, simulated for real (not a stored answer borrowed from another strain)
		const one = await evaluate([{ ...e, repeat: 1 }], { exact: true, span: Math.max(0.02, (num(e.lengthSec) / (num(e.lockedRate) || num(ctx.rate) || 1) + ctx.delaySec + 5) / 3600) });
		const p = one.r.plays[0];
		if (!p) continue;
		const sec = num(p.lengthMin) * 60 + ctx.delaySec;
		const gain = await gainsOf(one.r, { ...queue, entries: [e] });
		const goalXp = SKILLS.reduce((t, sk) => t + gain(p, sk) * worth(sk), 0);
		probes.push({ entry: { ...e, repeat: 1 }, rate: goalXp / Math.max(1, sec), heat: ((num(p.minutes) - num(p.before)) / Math.max(1, sec)) * 60, paired: 0, role: 'steady', from });
	}
	stop();

	// 4. coolers: the maps that bring the strain down; the one giving the most XP while it does, or the fastest
	at(3);
	const cooling = probes.filter((x) => x.heat < -0.05);
	const fastest = Math.min(0, ...cooling.map((x) => x.heat));
	const pickCoolers = coolers === 'max'
		? [...cooling].sort((a, b) => a.heat - b.heat).slice(0, 1)
		: [...cooling].filter((x) => x.heat <= fastest * 0.3).sort((a, b) => b.rate - a.rate).slice(0, 1);
	const cooler = pickCoolers[0];
	for (const x of probes) {
		x.role = x.heat > 0.05 ? 'heater' : x.heat < -0.05 ? 'cooler' : 'steady';
		// a heater's minute pays for the cooler minutes that bring its strain back
		const t = cooler && x.heat > 0 ? x.heat / -cooler.heat : 0;
		x.paired = cooler ? (x.rate + t * cooler.rate) / (1 + t) : x.rate;
	}
	const ranked = [...probes].sort((a, b) => b.paired - a.paired);

	// 5. build: the best by paired XP a second, and the cooler; started the way the strain now needs it
	at(4);
	// Cool down / Warm up: only maps that move the strain the right way, strongest first; else the best by paired XP
	const picks = mode === 'cool' ? ranked.filter((x) => x.heat < 0).sort((a, b) => a.heat - b.heat || b.rate - a.rate).slice(0, BUILD_MAPS)
		: mode === 'heat' ? ranked.filter((x) => x.heat > 0).sort((a, b) => b.heat - a.heat || b.rate - a.rate).slice(0, BUILD_MAPS)
			: ranked.filter((x) => x !== cooler).slice(0, BUILD_MAPS);
	const stage = stageOf(prep.nowBar);
	const heatFirst = (a, b) => b.heat - a.heat;
	let built = [...picks].sort(heatFirst).map((x) => x.entry);
	if (cooler && mode === 'best') built = stage === 'pushing' || stage === 'fatigued' ? [cooler.entry, ...built] : [...built, cooler.entry];
	const starts = [base, await evaluate(built)];

	// 6. repeats: every count (0 drops it) for every map, holding the others; again, until nothing gains
	const improve = async (from, label) => {
		let cur = from;
		for (let pass = 0; pass < REPEAT_PASSES; pass++) {
			let gained = false;
			for (let i = 0; i < cur.entries.length; i++) {
				for (let r = 0; r <= MAX_REPEAT; r++) {
					if (r === cur.entries[i].repeat) continue;
					if (r === 0 && cur.entries.length <= 1) continue;
					at(5, (pass * cur.entries.length + i + r / (MAX_REPEAT + 1)) / (REPEAT_PASSES * cur.entries.length), `${label} · ${cur.entries[i].title} ×${r}`);
					const entries = r === 0 ? cur.entries.filter((_, j) => j !== i) : cur.entries.map((e, j) => (j === i ? { ...e, repeat: r } : e));
					const t = await evaluate(entries);
					if (better(t.score, cur.score)) { cur = t; gained = true; if (r === 0) { i--; break; } }
				}
			}
			if (!gained) break;
		}
		return cur;
	};
	const improved = [];
	for (const [k, s] of starts.entries()) improved.push(await improve(s, k === 0 ? 'your queue' : 'built'));
	let best = improved.sort((a, b) => b.score - a.score)[0];

	// 7. order: each map moved to every place, keeping a move that gains
	at(6);
	for (let i = 0; i < best.entries.length; i++) {
		for (let j = 0; j < best.entries.length; j++) {
			if (i === j) continue;
			at(6, (i * best.entries.length + j) / (best.entries.length ** 2), best.entries[i].title);
			const entries = [...best.entries];
			const [m] = entries.splice(i, 1);
			entries.splice(j, 0, m);
			const t = await evaluate(entries);
			if (better(t.score, best.score)) best = t;
		}
	}

	// 8. exact: the winner and your queue, with real simulator answers for every play
	at(7);
	const exactBase = await evaluate(queue.entries, { exact: true });
	at(7, 0.5);
	const exactBest = await evaluate(best.entries, { exact: true });
	saveCache();
	const strip = ({ entries, score, xp, samples, peakAt, xpToPeak }) => ({ entries, score, xp, samples, peakAt, xpToPeak });
	return { base: strip(exactBase), best: strip(exactBest.score >= exactBase.score ? exactBest : exactBase), ranked, coolers: pickCoolers, row, tried,
		strain: { hours, knots: prep.knots, now: { t: 0, minutes: prep.startMinutes, bar: prep.nowBar, stage: stageOf(prep.nowBar) } } };
}
