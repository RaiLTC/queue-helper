// Look ahead, the scan's progress (or when the last one ran), and Scan / Stop.
// While scanning, only the progress text and the bar's transform change: no layout work.

import { useEffect, useState } from 'react';
import { TEXT } from '../../text.js';
import { agoText } from '../format.js';
import { type Store, useStore } from '../store.js';

export const ScanBar = ({ store, onScan, onStop }: { store: Store, onScan: () => void, onStop: () => void }) => {
	const scan = useStore(store, (s) => s.scan);
	const lookAhead = useStore(store, (s) => s.lookAhead);
	const scannedAt = useStore(store, (s) => s.forecast?.scannedAt ?? 0);
	// another character than the game's: its strain isn't the game's, so say where it comes from
	const strainFrom = useStore(store, (s) => s.forecast?.character?.strainFrom ?? 'game');
	const suggest = useStore(store, (s) => s.suggest);
	const jam = useStore(store, (s) => s.jam);
	const suggesting = suggest.status === 'running' || jam.status === 'running';
	const scanning = scan.status === 'scanning' || suggesting;

	// "Scanned 2m ago" stays current: a redraw every 30 seconds, only while it's on screen
	const [, tick] = useState(0);
	useEffect(() => {
		if (!scannedAt || scanning) return;
		const id = setInterval(() => tick((n) => n + 1), 30000);
		return () => clearInterval(id);
	}, [scannedAt, scanning]);

	// the field follows the look-ahead (it changes with the Default look ahead setting) but can be typed in freely
	const [text, setText] = useState(String(lookAhead));
	useEffect(() => setText(String(lookAhead)), [lookAhead]);
	const setHours = (value: string) => {
		setText(value);
		const n = Math.round(Number(value));
		if (n >= 1 && n <= 24) store.set({ lookAhead: n });
	};

	return (
		<div className="card scan">
			<label className="field">
				<span className="field-label">{TEXT.scan.lookAhead}</span>
				<input
					inputMode="numeric"
					value={text}
					aria-label={`${TEXT.scan.lookAhead} (hours)`}
					maxLength={2}
					onChange={(e) => setHours(e.currentTarget.value)}
					onKeyDown={(e) => { if (e.key === 'Enter' && !scanning) onScan(); }}
				/>
				<span className="field-unit">{TEXT.scan.hoursUnit}</span>
			</label>
			<div className="scan-mid" aria-live="polite">
				{jam.status === 'running' ? (
					<>
						<div className="scan-line">
							<span className="ellipsis">{TEXT.jam.working}{jam.text ? <span className="muted"> · {jam.text}</span> : null}</span>
							<span className="muted">{Math.round(jam.done * 100)}%</span>
						</div>
						<div className="progress"><i style={{ transform: `scaleX(${1 - jam.done})` }} /></div>
					</>
				) : suggest.status === 'running' ? (
					<>
						{/* Suggest's steps: the bar cut into one section a step, the step and what it's trying above it */}
						<div className="scan-line">
							<span className="ellipsis">{TEXT.suggest.stepOf(suggest.step + 1, TEXT.suggest.steps.length, TEXT.suggest.steps[suggest.step] ?? '')}{suggest.text ? <span className="muted"> · {suggest.text}</span> : null}</span>
							<span className="muted">{Math.round(((suggest.step + suggest.frac) / TEXT.suggest.steps.length) * 100)}%</span>
						</div>
						<div className="progress steps" style={{ gridTemplateColumns: `repeat(${TEXT.suggest.steps.length}, 1fr)` }}>
							{TEXT.suggest.steps.map((name, k) => (
								<span key={name} title={name} className={k === suggest.step ? 'step now' : 'step'}
									style={{ backgroundSize: `${TEXT.suggest.steps.length * 100}% 100%`, backgroundPosition: `${(k / (TEXT.suggest.steps.length - 1)) * 100}% 0` }}>
									{/* a cover over what's still to do, shrinking from the right (as the scan's bar does) */}
									<i style={{ transform: `scaleX(${k < suggest.step ? 0 : k === suggest.step ? 1 - Math.max(0.04, suggest.frac) : 1})` }} />
								</span>
							))}
						</div>
					</>
				) : scan.status === 'scanning' ? (
					<>
						<div className="scan-line">
							<span>{scan.text}</span>
							<span className="muted">{Math.round(scan.done * 100)}%</span>
						</div>
						<div className="progress"><i style={{ transform: `scaleX(${1 - scan.done})` }} /></div>
					</>
				) : scan.status === 'error' ? (
					<span className="error">{scan.message}</span>
				) : (
					<span className="muted right">
						{strainFrom !== 'game' && <span className="warn">{strainFrom === 'rested' ? TEXT.scan.strainRested : TEXT.scan.strainUnknown} · </span>}
						{scannedAt ? TEXT.scan.ago(agoText(Date.now() - scannedAt)) : TEXT.scan.never}
					</span>
				)}
			</div>
			{scanning
				? <button type="button" className="btn btn-stop" onClick={onStop}>{TEXT.scan.stop}</button>
				: <button type="button" className="btn" onClick={onScan}>{TEXT.scan.scan}</button>}
		</div>
	);
};
