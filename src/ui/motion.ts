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

/** Whether numbers count up: animations on, and Counting numbers too. */
export const useCounting = (store: Store): boolean => {
	const on = useStore(store, (s) => s.settings.animNumbers);
	return useMotion(store) && on;
};

/** Ease-out (quartic): fast at first, settling into place. */
const easeOut = (t: number) => 1 - (1 - t) ** 4;

/** A number that counts from its last value to `target` over `ms`, one update a frame. The first time it counts up
 *  from 0, or with `fromStart` false starts right at its value (a number that only glides when it changes). */
export const useCountUp = (target: number, animate: boolean, ms = 700, fromStart = true): number => {
	const first = animate && fromStart ? 0 : target;
	const [shown, setShown] = useState(first);
	const from = useRef(first);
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


/** `value`, kept a moment (`ms`) after it turns null: what's folding away stays drawn while it folds. */
export const useLinger = <T,>(value: T | null, ms = 450): T | null => {
	const [kept, setKept] = useState<T | null>(value);
	useEffect(() => {
		if (value !== null) { setKept(value); return; }
		const id = setTimeout(() => setKept(null), ms);
		return () => clearTimeout(id);
	}, [value, ms]);
	return value ?? kept;
};
