// The Levels page's numbers: for a skill (or the overall level), where it is, where the queue takes it within the
// look-ahead, when it reaches each of its bar's marks, the next level and its goal (prestige for a skill, rebirth for
// the overall level), and, past the look-ahead, when it would at the same pace. No DOM.

import { gainLevels, levelOf, xpForLevel } from './rules/fatigue.js';

/**
 * @typedef {{ t: number, xp: number }} Step  a play's end (seconds from now) and the XP it gives
 * @typedef {{
 *   start: number, end: number, peak: number, need: number, toGo: number, cum: number, perH: number,
 *   readyAt: number | undefined, readySec: number, nextSec: number,
 *   marks: number[], markAt: Record<number, number>, atHours: number[],
 * }} Progress
 */

/** The overall level's rebirth: 110 in the first generation, 10 more each one after. */
export const rebirthLevel = (generation) => 110 + (Math.max(1, generation) - 1) * 10;

/**
 * The bar's marks, from where it starts to the goal. Below 100: 0-20-40-60-80-100 (50-60-...-100 from 50). From 100:
 * a step a level up to the prestige (2 when it's 6 to 10 away, starting at 105 once past it). The overall level
 * comes slowly past 100, so five levels at a time. Already at the goal: one piece up to it (the overall level keeps
 * counting past its rebirth, one level at a time).
 */
export const marksOf = (start, need, overall) => {
	if (start >= need) return overall ? [Math.floor(start), Math.floor(start) + 1] : [need - 1, need];
	const out = [];
	if (start < 100) {
		const base = start < 50 ? 0 : 50, step = start < 50 ? 20 : 10;
		for (let m = base; m < 100; m += step) out.push(m);
		out.push(100);
	} else if (overall) {
		const base = 100 + Math.floor((start - 100) / 5) * 5;
		for (let m = base; m <= base + 5; m++) out.push(m);
	} else {
		const base = start >= 105 ? 105 : 100, span = need - base, step = span <= 5 ? 1 : Math.ceil(span / 5);
		for (let m = base; m < need; m += step) out.push(m);
		out.push(Math.max(need, base + 1));
	}
	return out;
};

/**
 * One skill's (or the overall level's) progress.
 * @param {{ level: number, xp: number, need: number, steps: Step[], spanSec: number, hours: number[], overall?: boolean }} o
 *   `level` and `xp`: the whole level and the XP into it; `need`: the goal level; `steps`: the XP the queue gives, play
 *   by play; `spanSec`: the look-ahead; `hours`: the times (in hours) to tell the level at
 * @returns {Progress}
 */
export const progressOf = ({ level, xp, need, steps, spanSec, hours, overall = false }) => {
	const start = levelOf(level, xp);
	const cost = xpForLevel(level);
	let toGo = 0;
	if (level < need) { toGo = cost - xp; for (let l = level + 1; l < need; l++) toGo += xpForLevel(l); }
	const marks = marksOf(start, need, overall);
	/** @type {Record<number, number>} */
	const markAt = {};
	const atHours = [];
	let cum = 0, readyAt = level >= need ? 0 : undefined, nextAt, h = 0;
	for (const s of steps) {
		while (h < hours.length && s.t > hours[h] * 3600 + 1e-6) { const g = gainLevels(level, xp, cum); atHours.push(levelOf(g.level, g.xp)); h++; }
		cum += s.xp;
		const g = gainLevels(level, xp, cum);
		const lv = levelOf(g.level, g.xp);
		if (nextAt === undefined && g.level > level) nextAt = s.t;
		if (readyAt === undefined && g.level >= need) readyAt = s.t;
		for (const m of marks) if (markAt[m] === undefined && m > start && lv >= m) markAt[m] = s.t;
	}
	while (h < hours.length) { const g = gainLevels(level, xp, cum); atHours.push(levelOf(g.level, g.xp)); h++; }
	const gEnd = gainLevels(level, xp, cum);
	const perH = spanSec > 0 ? (cum / spanSec) * 3600 : 0;
	// past the look-ahead: the same pace, kept up
	const later = (left) => (perH > 0 ? spanSec + (Math.max(0, left - cum) / perH) * 3600 : Infinity);
	return {
		// peak: the highest it gets in the look-ahead (the end, unless a route's upgrades take levels off on the way)
		start, end: levelOf(gEnd.level, gEnd.xp), peak: levelOf(gEnd.level, gEnd.xp), need, toGo, cum, perH,
		readyAt, readySec: readyAt ?? later(toGo), nextSec: nextAt ?? later(cost - xp),
		marks, markAt, atHours,
	};
};
