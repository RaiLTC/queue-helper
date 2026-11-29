// The plays ahead, one row each (repeats and loops included): the map's number in the queue, its song over its
// difficulty, its XP, how much of it strains you, and the bar after it with the game's arrows (‹ cools on the
// left, › warms on the right). Behind each row, its map's background, blurred and dimmed (Map backgrounds setting).

import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import { backgroundOf } from '../../core/backgrounds.js';
import { TEXT } from '../../text.js';
import { durText, lengthText, mapParts, pctText, xpText } from '../format.js';
import { type Store, useStore } from '../store.js';
import { zoneOf } from '../zones.js';

/** A map's blurred background, once it's baked (null until then, or when it has none). */
const useBackground = (beatmapId: number | undefined, on: boolean): string | null => {
	const [url, setUrl] = useState<string | null>(null);
	useEffect(() => {
		if (!on || !beatmapId) { setUrl(null); return; }
		let live = true;
		void backgroundOf(beatmapId).then((u: string | null) => { if (live) setUrl(u); });
		return () => { live = false; };
	}, [beatmapId, on]);
	return url;
};

const Row = ({ children, beatmapId, backgrounds }: { children: ReactNode, beatmapId?: number, backgrounds: boolean }) => {
	const bg = useBackground(beatmapId, backgrounds);
	return <div className={bg ? 'row has-bg' : 'row'} style={bg ? { '--bg': `url("${bg}")` } as CSSProperties : undefined}>{children}</div>;
};

export const QueueForecast = ({ store }: { store: Store }) => {
	const f = useStore(store, (s) => s.forecast);
	const backgrounds = useStore(store, (s) => s.settings.mapBackgrounds);
	if (!f) return null;
	const shown = f.plays.slice(0, Math.min(200, Math.max(20, f.loop.plays * 2 + 5)));
	const cols = TEXT.overview.cols;

	return (
		<div className="card queue">
			<div className="card-head">
				<span className="card-title">{TEXT.overview.queue}</span>
				{f.loop.sec > 0 && <span className="muted">{TEXT.overview.loop(f.loop.plays, durText(f.loop.sec))}</span>}
			</div>
			<div className="row row-head">
				<span>{cols.number}</span><span>{cols.map}</span><span>{cols.xp}</span><span>{cols.strain}</span><span className="bar-head">{cols.bar}</span>
			</div>
			<div className="rows">
				{shown.map((p, i) => {
					const warm = p.trend > 0, cool = p.trend < 0;
					const { title, difficulty } = mapParts(p.title);
					return (
						<Row key={i} beatmapId={p.beatmapId} backgrounds={backgrounds}>
							<span className="muted">{p.entry + 1}</span>
							<span className="map-cell" title={p.title}>
								<span className="ellipsis">{title}{p.passed ? '' : <span className="error"> · {TEXT.overview.failed}</span>}</span>
								{difficulty && <span className="ellipsis muted">{difficulty}</span>}
							</span>
							<span>{xpText(p.xp)}</span>
							<span>{lengthText(p.strained)} <span className="muted">/ {lengthText(p.lengthMin)}</span></span>
							<span className="bar-cell" title={warm ? TEXT.overview.heats : cool ? TEXT.overview.cools : undefined}>
								<span className="arrows cool">{cool ? '‹'.repeat(-p.trend) : ''}</span>
								<span style={{ color: zoneOf(p.bar).color }}>{pctText(p.bar)}</span>
								<span className="arrows warm">{warm ? '›'.repeat(p.trend) : ''}</span>
							</span>
						</Row>
					);
				})}
			</div>
		</div>
	);
};
