// Jam: for each queue map that gives Speed Jam or Memory XP, its next plays (Tries now, then one more each) with both
// skills' XP, a chart of them with your real plays as dots, and the check against your plays at the Tries they had.
// It runs by itself when the page opens on a new scan; its progress shows on the scan bar.

import { type CSSProperties, Fragment, useEffect, useRef, useState } from 'react';
import type { JamMap } from '../../core/jam.js';
import { TEXT } from '../../text.js';
import { backdrop, useBackground } from '../background.js';
import { Stepper } from '../components/controls.js';
import { Icon } from '../components/Icon.js';
import { Xp } from '../components/Xp.js';
import { mapParts, xpText } from '../format.js';
import { colorOf } from '../skills.js';
import { type Store, useStore } from '../store.js';

const T = TEXT.jam;
/** How far real and forecast may differ before the check calls it off. */
const OFF_LIMIT = 0.15;

const signed = (d: number) => (Math.abs(d) < 0.5 ? <span className="muted">±0</span> : <span className={d > 0 ? 'good' : 'warn'}>{d > 0 ? '+' : '−'}{xpText(Math.abs(d))}</span>);

/** A map's tab: its background, its song. */
const MapTab = ({ store, m, on, onPick }: { store: Store, m: JamMap, on: boolean, onPick: () => void }) => {
	const { title, difficulty } = mapParts(m.title);
	return (
		<button type="button" role="tab" aria-selected={on} {...backdrop(useBackground(store, m.beatmapId), on ? 'jam-tab on' : 'jam-tab')} onClick={onPick} title={m.title}>
			<span className="ellipsis">{title}</span><span className="ellipsis muted">{difficulty}</span>
		</button>
	);
};

/** Speed Jam and Memory over Tries: the forecast as lines (next plays), your real plays as dots, the forecast for
 *  those same plays as rings. */
const Chart = ({ m }: { m: JamMap }) => {
	const W = 640, H = 170, X0 = 44, X1 = W - 12, Y0 = 10, Y1 = H - 24;
	const pts = [...m.next.map((p) => p.tries), ...m.real.map((p) => p.tries)];
	const lo = Math.min(...pts), hi = Math.max(...pts, lo + 1);
	const top = Math.max(1, ...m.next.flatMap((p) => [p.speedjam, p.memory]), ...m.real.flatMap((p) => [p.real.speedjam, p.real.memory, p.sim.speedjam, p.sim.memory]));
	const x = (t: number) => X0 + ((t - lo) / (hi - lo)) * (X1 - X0);
	const y = (v: number) => Y1 - (v / top) * (Y1 - Y0);
	const line = (k: 'speedjam' | 'memory') => m.next.map((p, i) => `${i ? 'L' : 'M'}${x(p.tries).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(' ');
	const ticks = [0, 0.5, 1].map((f) => top * f);
	return (
		<svg className="jam-chart" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
			{ticks.map((v) => <g key={v}><line className="grid" x1={X0} x2={X1} y1={y(v)} y2={y(v)} /><text className="axis" x={X0 - 6} y={y(v) + 4} textAnchor="end">{xpText(v)}</text></g>)}
			<line className="jam-now" x1={x(m.start)} x2={x(m.start)} y1={Y0} y2={Y1} />
			<text className="axis" x={x(lo)} y={H - 6} textAnchor="start">{lo}</text>
			<text className="axis" x={x(hi)} y={H - 6} textAnchor="end">{hi}</text>
			<text className="axis" x={x(m.start)} y={H - 6}>{T.tries} {m.start}</text>
			{(['speedjam', 'memory'] as const).map((k) => (
				<g key={k} style={{ color: colorOf(k) }}>
					<path className="jam-line" d={line(k)} pathLength={1} />
					{m.real.map((p, i) => <Fragment key={i}>
						<circle className="jam-sim" cx={x(p.tries)} cy={y(p.sim[k])} r={4} />
						<circle className="jam-real" cx={x(p.tries)} cy={y(p.real[k])} r={3} />
					</Fragment>)}
				</g>
			))}
		</svg>
	);
};

export const JamPage = ({ store, onJam }: { store: Store, onJam: (count: number) => void }) => {
	const jam = useStore(store, (s) => s.jam);
	const scannedAt = useStore(store, (s) => s.forecast?.scannedAt ?? 0);
	const unsupported = useStore(store, (s) => s.unsupported);
	const [count, setCount] = useState(12);
	const [pick, setPick] = useState(0);
	const [checkOpen, setCheckOpen] = useState(false);
	// runs by itself for a new scan, or a new number of plays (once each: a failure waits for the next change)
	const asked = useRef('');
	useEffect(() => {
		const key = `${scannedAt}:${count}`;
		if (!scannedAt || jam.status === 'running' || asked.current === key) return;
		if (jam.status === 'done' && jam.at === scannedAt && jam.count === count) { asked.current = key; return; }
		asked.current = key;
		onJam(count);
	}, [scannedAt, count, jam, onJam]);
	if (unsupported) return <div className="card empty">{(TEXT.errors.noForecast as (m: string) => string)(unsupported)}</div>;
	if (!scannedAt) return <div className="card empty">{TEXT.overview.start}</div>;
	if (jam.status === 'error') return <div className="card error">{jam.message}</div>;
	if (jam.status !== 'done') return <div className="card empty">{T.working}…</div>;
	if (!jam.maps.length) return <div className="card empty">{T.none}</div>;

	const m = jam.maps[Math.min(pick, jam.maps.length - 1)]!;
	const rows = m.next;
	const peakRow = rows.reduce((best, x) => (x.memory > best.memory ? x : best), rows[0]!);
	const peaked = peakRow.memory > 0 && peakRow !== rows[rows.length - 1];
	const both = (p: { speedjam: number, memory: number }) => p.speedjam + p.memory;
	const realAll = m.real.reduce((t, p) => t + both(p.real), 0), simAll = m.real.reduce((t, p) => t + both(p.sim), 0);
	const off = simAll > 0 && m.real.length ? realAll / simAll - 1 : null;
	const pct = (v: number) => (v >= 0.995 ? '100%' : v < 0.01 ? '<1%' : `${Math.round(v * 100)}%`);

	return (
		<>
			<div className="card jam-head">
				<div className="jam-tabs" role="tablist">{jam.maps.map((x, i) => <MapTab key={x.beatmapId} store={store} m={x} on={x === m} onPick={() => setPick(i)} />)}</div>
				<label className="jam-count"><span className="muted">{T.plays}</span><Stepper label={T.plays} value={count} min={1} max={40} onChange={setCount} /></label>
			</div>
			<div className="card jam-map" key={m.beatmapId}>
				<div className="card-head">
					<span className="card-title">{T.next}</span>
					<span className="muted">{T.triesNow(m.start)} · {T.share(pct(m.share))} · {peaked ? T.peak(peakRow.tries) : peakRow.memory > 0 ? T.rising(peakRow.tries) : ''}</span>
				</div>
				<Chart m={m} />
				<div className="jam-legend muted">
					<span><i className="sw" style={{ background: colorOf('speedjam') }} />{T.speedjam}</span>
					<span><i className="sw" style={{ background: colorOf('memory') }} />{T.memory}</span>
					<span><i className="dot-real" />{T.legendReal}</span><span><i className="dot-sim" />{T.legendForecast}</span>
				</div>
				<div className="jam-row jam-th"><span>{T.tries}</span><span>{T.speedjam}</span><span>{T.change}</span><span>{T.memory}</span><span>{T.change}</span><span>{T.both}</span></div>
				{rows.map((x, i) => {
					const prev = rows[i - 1];
					return (
						<div key={x.tries} className={peaked && x === peakRow ? 'jam-row peak' : 'jam-row'} style={{ '--i': i } as CSSProperties}>
							<span className="muted">{x.tries}</span>
							<span><Xp value={x.speedjam} /></span><span>{prev ? signed(x.speedjam - prev.speedjam) : ''}</span>
							<span><Xp value={x.memory} /></span><span>{prev ? signed(x.memory - prev.memory) : ''}</span>
							<span><b><Xp value={both(x)} /></b></span>
						</div>
					);
				})}
			</div>
			<div className={checkOpen ? 'card check open' : 'card check'}>
				<button type="button" className="card-head check-head" aria-expanded={checkOpen} onClick={() => setCheckOpen(!checkOpen)}>
					<span className="card-title"><span className="check-chevron" aria-hidden="true"><Icon name="chevron" /></span>{T.check}</span>
					<span className={off !== null && Math.abs(off) > OFF_LIMIT ? 'muted warn' : 'muted'}>{off === null ? T.checkNone : Math.abs(off) <= OFF_LIMIT ? T.checkLine(Math.round(Math.abs(off) * 100), m.real.length) : T.checkOff(Math.round(Math.abs(off) * 100), m.real.length)}</span>
				</button>
				<div className="check-fold" aria-hidden={!checkOpen}><div className="check-body">
					<div className="jam-row jam-check jam-th"><span>{T.tries}</span><span>{T.speedjam} · {T.forecast}</span><span>{T.real}</span><span>{T.memory} · {T.forecast}</span><span>{T.real}</span><span>{T.offBy}</span></div>
					{m.real.map((p, i) => {
						const o = both(p.sim) > 0 ? both(p.real) / both(p.sim) - 1 : null;
						return (
							<div key={i} className="jam-row jam-check">
								<span className="muted">{p.tries}</span>
								<span className="muted">{xpText(p.sim.speedjam)}</span><span>{xpText(p.real.speedjam)}</span>
								<span className="muted">{xpText(p.sim.memory)}</span><span>{xpText(p.real.memory)}</span>
								<span className={o === null ? 'muted' : Math.abs(o) > OFF_LIMIT ? 'warn' : 'good'}>{o === null ? '–' : `${o >= 0 ? '+' : '−'}${Math.round(Math.abs(o) * 100)}%`}</span>
							</div>
						);
					})}
				</div></div>
			</div>
		</>
	);
};
