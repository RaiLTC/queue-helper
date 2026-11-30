// The stage you're in, as weather behind the gauge or the bar: frost and falling snow when Cold, rising warmth when
// Warming up, a golden shimmer at Peak, embers when Pushing, a slow haze when Fatigued. A few particles at most,
// moving by transform and opacity only, and none at all with Stage effects or Animations off (or reduced motion).

import type { CSSProperties } from 'react';
import type { Zone } from '../zones.js';

/** How many particles each stage has: little enough to cost nothing. */
const COUNT: Record<Zone['id'], number> = { cold: 14, warming: 7, peak: 9, pushing: 10, fatigued: 0 };

/** The same scatter every time (no flicker on redraws): a small seeded generator. */
const scatter = (n: number, seed: number) => {
	let s = seed;
	const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
	return Array.from({ length: n }, () => ({ x: rnd(), y: rnd(), d: rnd(), t: rnd(), z: rnd(), w: rnd() }));
};

export const StageFx = ({ stage }: { stage: Zone['id'] }) => (
	// keyed by the stage: a new stage fades in fresh
	<div key={stage} className={`stage-fx fx-${stage}`} aria-hidden="true">
		{scatter(COUNT[stage], stage.length * 7919).map((p, i) => (
			<i key={i} style={{
				'--x': `${(p.x * 100).toFixed(1)}%`, '--y': `${(p.y * 100).toFixed(1)}%`,
				'--delay': `${(-p.d * 12).toFixed(2)}s`, '--dur': `${(7 + p.t * 7).toFixed(2)}s`,
				'--size': (0.6 + p.z * 0.8).toFixed(2), '--sway': `${((p.w - 0.5) * 40).toFixed(0)}px`,
			} as CSSProperties} />
		))}
	</div>
);
