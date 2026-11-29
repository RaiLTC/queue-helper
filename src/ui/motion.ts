// Motion: whether to animate, and numbers that count up to their value.
// The CSS animations stop by themselves with the Animations setting (the window's `still` class) or the system's
// reduced motion; the few animations driven from script ask useMotion first.

import { useEffect, useRef, useState } from 'react';
import { type Store, useStore } from './store.js';

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Whether to animate: the Animations setting is on and the system doesn't ask for reduced motion. */
export const useMotion = (store: Store): boolean => {
	const on = useStore(store, (s) => s.settings.animations);
	return on && !reduced();
};

/** Ease-out (quartic): fast at first, settling into place. */
const easeOut = (t: number) => 1 - (1 - t) ** 4;

/** A number that counts from its last value (0 the first time) to `target` over `ms`, one update a frame. */
export const useCountUp = (target: number, animate: boolean, ms = 700): number => {
	const [shown, setShown] = useState(animate ? 0 : target);
	const from = useRef(animate ? 0 : target);
	useEffect(() => {
		if (!animate || !Number.isFinite(target)) { from.current = target; setShown(target); return; }
		const start = performance.now(), a = from.current;
		let frame = 0;
		const step = (now: number) => {
			const t = Math.min(1, (now - start) / ms);
			const v = a + (target - a) * easeOut(t);
			from.current = v;
			setShown(v);
			if (t < 1) frame = requestAnimationFrame(step);
		};
		frame = requestAnimationFrame(step);
		return () => cancelAnimationFrame(frame);
	}, [target, animate, ms]);
	return shown;
};
