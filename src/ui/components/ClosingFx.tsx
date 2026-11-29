// The Fun closings' pieces: what's left of the window as it goes (sparks, debris, embers, paper, ice, drips,
// confetti), laid over where it was (`rect`). The window itself only moves, fades or is cut away (closing.css); the
// pieces are a few small layers that move by transform and opacity, then the whole thing is removed.

import type { CSSProperties } from 'react';
import type { CloseAnimation } from '../../settings.js';

export type Closing = Exclude<CloseAnimation, 'random'>;
type Rect = { left: number, top: number, width: number, height: number };

/** How long each closing takes: the window's part (it hides after `ms`), and its pieces (from `fxAt`, for `fxMs`). */
export const CLOSINGS: Record<Closing, { ms: number, fxAt: number, fxMs: number }> = {
	fade: { ms: 170, fxAt: 0, fxMs: 0 },
	blackhole: { ms: 480, fxAt: 480, fxMs: 700 },
	explode: { ms: 220, fxAt: 0, fxMs: 950 },
	burn: { ms: 750, fxAt: 0, fxMs: 1100 },
	paper: { ms: 700, fxAt: 0, fxMs: 1300 },
	freeze: { ms: 640, fxAt: 0, fxMs: 1400 },
	wind: { ms: 650, fxAt: 0, fxMs: 1100 },
	melt: { ms: 760, fxAt: 0, fxMs: 1000 },
	pop: { ms: 470, fxAt: 440, fxMs: 900 },
};
/** The Fun ones, for Random. */
export const FUN_CLOSINGS: Closing[] = ['blackhole', 'explode', 'burn', 'paper', 'freeze', 'wind', 'melt', 'pop'];

/** The same scatter for the same piece each time: a small seeded generator. */
const rand = (seed: number) => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
const CONFETTI = ['#3b82f6', '#ef4444', '#e8c147', '#ff66aa', '#f0883e', '#c084fc', '#a3e635', '#22c55e'];

const piece = (vars: Record<string, string | number>): CSSProperties => vars as CSSProperties;

export const ClosingFx = ({ kind, rect }: { kind: Closing, rect: Rect }) => {
	const r = rand(kind.length * 977);
	const { width: w, height: h } = rect;
	const box: CSSProperties = { left: rect.left, top: rect.top, width: w, height: h };
	let bits: JSX.Element[] = [];
	if (kind === 'blackhole') {
		// sparks from where it vanished
		bits = [<span key="f" className="cf-flash" />, ...Array.from({ length: 16 }, (_, i) => {
			const a = (i / 16) * 360 + ((i * 37) % 19) - 9, d = 70 + ((i * 53) % 90);
			return <i key={i} className="cf-spark" style={piece({ '--a': `${a}deg`, '--d': `${d}px`, '--w': `${8 + ((i * 29) % 12)}px` })} />;
		})];
	} else if (kind === 'explode') {
		// a flash, then debris flying out and falling
		bits = [<span key="f" className="cf-flash big" />, ...Array.from({ length: 26 }, (_, i) => {
			const a = r() * Math.PI * 2, d = 140 + r() * 320, s = 8 + r() * 22;
			return <i key={i} className={i % 4 ? 'cf-debris' : 'cf-ember'} style={piece({ '--x': `${w / 2 + (r() - 0.5) * w * 0.3}px`, '--y': `${h / 2 + (r() - 0.5) * h * 0.3}px`, '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d + 120}px`, '--rot': `${(r() - 0.5) * 900}deg`, '--s': `${s}px`, '--delay': `${r() * 60}ms` })} />;
		})];
	} else if (kind === 'burn') {
		// the burning edge sweeping down, embers rising off it as it passes
		bits = [<span key="edge" className="cf-burn-edge" style={piece({ '--h': `${h}px` })} />, ...Array.from({ length: 28 }, (_, i) => {
			const y = r() * h;
			return <i key={i} className="cf-ember small" style={piece({ '--x': `${r() * w}px`, '--y': `${y}px`, '--dx': `${(r() - 0.5) * 60}px`, '--dy': `${-60 - r() * 120}px`, '--rot': '0deg', '--s': `${3 + r() * 4}px`, '--delay': `${(y / h) * 700}ms` })} />;
		})];
	} else if (kind === 'paper') {
		// strips peeling off top to bottom, falling and spreading
		const n = 10;
		bits = Array.from({ length: n }, (_, i) => (
			<i key={i} className="cf-strip" style={piece({ '--y': `${(i / n) * h}px`, '--sh': `${h / n + 1}px`, '--dx': `${(r() - 0.5) * 520}px`, '--dy': `${200 + r() * 260}px`, '--rot': `${(r() - 0.5) * 70}deg`, '--delay': `${i * 65}ms` })} />
		));
	} else if (kind === 'freeze') {
		// frost spreads over it, then it shatters into ice
		bits = [<span key="frost" className="cf-frost" />, ...Array.from({ length: 24 }, (_, i) => {
			const x = r() * w, y = r() * h, s = 18 + r() * 46;
			return <i key={i} className="cf-ice" style={piece({ '--x': `${x}px`, '--y': `${y}px`, '--s': `${s}px`, '--dx': `${(x - w / 2) * (0.4 + r() * 0.5)}px`, '--dy': `${120 + r() * 260}px`, '--rot': `${(r() - 0.5) * 240}deg`, '--clip': `polygon(${r() * 40}% 0, 100% ${r() * 50}%, ${50 + r() * 50}% 100%, 0 ${40 + r() * 60}%)` })} />;
		})];
	} else if (kind === 'wind') {
		// bits of it torn off and carried after it
		bits = Array.from({ length: 20 }, (_, i) => (
			<i key={i} className="cf-bit" style={piece({ '--x': `${w * (0.3 + r() * 0.7)}px`, '--y': `${r() * h}px`, '--dx': `${500 + r() * 500}px`, '--dy': `${(r() - 0.6) * 260}px`, '--rot': `${(r() - 0.5) * 720}deg`, '--s': `${10 + r() * 22}px`, '--delay': `${r() * 300}ms` })} />
		));
	} else if (kind === 'melt') {
		// drips running down from its bottom edge
		bits = Array.from({ length: 12 }, (_, i) => (
			<i key={i} className="cf-drip" style={piece({ '--x': `${((i + 0.5) / 12) * w + (r() - 0.5) * 30}px`, '--y': `${h * 0.85}px`, '--dl': `${60 + r() * 140}px`, '--s': `${8 + r() * 14}px`, '--delay': `${150 + r() * 300}ms` })} />
		));
	} else if (kind === 'pop') {
		// it bursts: confetti everywhere
		bits = [<span key="f" className="cf-flash" />, ...Array.from({ length: 30 }, (_, i) => {
			const a = r() * Math.PI * 2, d = 120 + r() * 300;
			return <i key={i} className="cf-confetti" style={piece({ '--x': `${w / 2}px`, '--y': `${h / 2}px`, '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d + 160}px`, '--rot': `${(r() - 0.5) * 1080}deg`, '--c': CONFETTI[i % CONFETTI.length]!, '--delay': `${r() * 40}ms` })} />;
		})];
	}
	return <div className={`closing-fx cf-${kind}`} style={box} aria-hidden="true">{bits}</div>;
};
