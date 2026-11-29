// An XP number in its tier's colour: grey under 1K, then green, blue, purple, gold and orange up to 10M, and from 10M
// on fire (an animated flame gradient). Number colours in Settings turns the colours off (styles.css).

import type { ReactNode } from 'react';
import { xpText } from '../format.js';

/** The tiers' upper bounds: 1K, 10K, 100K, 1M, 5M, 10M; past the last, fire. */
const TIERS = [1e3, 1e4, 1e5, 1e6, 5e6, 1e7];
export const tierOf = (v: number): number => { const i = TIERS.findIndex((t) => v < t); return i < 0 ? TIERS.length : i; };

/** `value`: the number the tier is picked by (as shown, in its unit); `children`: what to show, else `value` as XP. */
export const Xp = ({ value, children }: { value: number, children?: ReactNode }) => (
	<span className={`xp-n xp-t${tierOf(value)}`}>{children ?? xpText(value)}</span>
);
