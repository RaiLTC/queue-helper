// The warm-up gauge: the five stages on a 240° arc, sized by the Proportions setting. The stage you're in is
// highlighted, a solid needle marks now and, with a forecast, a dashed one where you'll be (the end of the
// look-ahead, or the graph's hovered time).

import type { CSSProperties } from 'react';
import { durShort, pctText } from '../format.js';
import { type Store, useStore } from '../store.js';
import { useStrainView } from '../strainView.js';
import { layoutOf } from '../summary.js';
import { ZONES, stageName, zoneOf } from '../zones.js';
import { useCounting } from '../motion.js';
import { Glide } from './Glide.js';
import { StageFx } from './StageFx.js';
import { StrainSummary } from './StrainSummary.js';

const START = 150, SWEEP = 240, CX = 85, CY = 72, R = 64, GAP = 0.006;

const point = (at: number, r: number): [number, number] => {
	const a = ((START + SWEEP * at) * Math.PI) / 180;
	return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
};
const arc = (from: number, to: number): string => {
	const [x1, y1] = point(from, R), [x2, y2] = point(to, R);
	return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 ${SWEEP * (to - from) > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
};
/** The forecast needle: drawn at the gauge's start and turned to its place, so it glides round the dial as the graph's
 *  hovered time moves (a CSS transition on the turn), like the bar's. Its time follows it the same way. */
const GhostNeedle = ({ at, t, animate }: { at: number, t: number, animate: boolean }) => {
	const [x1, y1] = point(0, 52), [x2, y2] = point(0, 76);
	const [lx, ly] = point(at, 88);
	return (
		<>
			<line className="needle ghost" x1={x1} y1={y1} x2={x2} y2={y2} style={{ transform: `rotate(${(SWEEP * at).toFixed(2)}deg)`, '--from': '0deg' } as CSSProperties} />
			<text className="ghost-label" x={0} y={4} style={{ transform: `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)` }}><Glide value={t} format={durShort} animate={animate} /></text>
		</>
	);
};

const Needle = ({ at, from, to, className }: { at: number, from: number, to: number, className: string }) => {
	const [x1, y1] = point(at, from), [x2, y2] = point(at, to);
	// --from: how far back to the gauge's start it swings in from, when it's drawn
	return <line className={className} x1={x1} y1={y1} x2={x2} y2={y2} style={{ '--from': `${-SWEEP * at}deg` } as CSSProperties} />;
};

export const Gauge = ({ store }: { store: Store }) => {
	const view = useStrainView(store);
	const mode = useStore(store, (s) => s.settings.proportions);
	const fx = useStore(store, (s) => s.settings.stageEffects);
	const animate = useCounting(store);
	if (!view) return null;

	const { edges, now, ghost } = layoutOf(view.knots, view.minutes, mode, view.ghost?.sample ?? null);
	const current = zoneOf(view.bar);

	return (
		<div className="card gauge-card fx-host">
			{fx && <StageFx stage={current.id} />}
			<div className="gauge">
				<svg viewBox="-10 -12 190 145" aria-hidden="true">
					{ZONES.map((z, i) => (
						<path key={z.id} d={arc(edges[i]! + GAP, Math.max(edges[i]! + GAP, edges[i + 1]! - GAP))} stroke={z.color} className={z === current ? 'zone on' : 'zone'} pathLength={1} style={{ animationDelay: `${i * 70}ms` }} />
					))}
					{ghost !== null && view.ghost && (
						<>
							<GhostNeedle at={ghost} t={view.ghost.t} animate={animate} />
						</>
					)}
					<Needle className="needle" at={now} from={53} to={75} />
				</svg>
				<div className="gauge-center">
					<div className="stage-name" style={{ color: current.color }}>{stageName(view.bar)}</div>
					<div className="muted">{pctText(view.bar)}</div>
				</div>
			</div>
			<StrainSummary view={view} animate={animate} />
		</div>
	);
};
