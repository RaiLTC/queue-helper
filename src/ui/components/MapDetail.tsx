// A map's XP breakdown (XP page's Per Map, Queue Forecast): its numbers over the look-ahead, then each skill it trains
// with its share, rate and total, as an opened skill on the Levels page shows it.

import type { CSSProperties } from 'react';
import type { MapXp } from '../../core/scan.js';
import type { RateUnit } from '../../settings.js';
import { TEXT } from '../../text.js';
import { durText, xpText } from '../format.js';
import { SkillName, colorOf } from '../skills.js';
import { Xp } from './Xp.js';

const T = TEXT.xp;
const SECONDS: Record<RateUnit, number> = { h: 3600, m: 60, s: 1 };
const RATE_LABEL: Record<RateUnit, string> = { h: T.perHour, m: T.perMinute, s: T.perSecond };

/** The queue's average XP a minute and all its XP, for a map's share and how it compares. */
export const queueTotals = (maps: MapXp[]) => {
	const all = maps.reduce((t, m) => t + m.xp, 0);
	return { all, avg: all / Math.max(1e-9, maps.reduce((t, m) => t + m.minutes, 0)) };
};

/** A map's XP breakdown, as an opened skill on the Levels page: its numbers, then each skill it trains with its share,
 *  rate and total. */
export const MapDetail = ({ m, unit, hours, all, avg }: { m: MapXp, unit: RateUnit, hours: number, all: number, avg: number }) => {
	const skills = Object.entries(m.skills).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
	const top = Math.max(1, ...skills.map(([, v]) => v));
	const rate = m.minutes > 0 ? m.xp / m.minutes : 0;
	const vs = avg > 0 ? rate / avg - 1 : 0;
	// a skill's rate while the map plays, in the page's unit
	const rateOf = (v: number) => (m.minutes > 0 ? (v / m.minutes) * (SECONDS[unit] / 60) : 0);
	const fmt = (v: number) => (v >= 1000 ? xpText(v) : v >= 10 ? String(Math.round(v)) : v.toFixed(1));
	return (
		<div className="map-detail">
			<div>
				<div className="lv-dh">{T.mapXp}</div>
				<div className="lv-kv">
					<span className="muted">{RATE_LABEL[unit]}</span><span><Xp value={rateOf(m.xp)}>{fmt(rateOf(m.xp))}</Xp></span>
					<span className="muted">{T.perPlay}</span><span><Xp value={m.xp / Math.max(1, m.plays)} /></span>
					<span className="muted">{T.inLook(hours)}</span><span><Xp value={m.xp} /></span>
					<span className="muted">{T.plays}</span><span>{m.plays}</span>
					<span className="muted">{T.minutes}</span><span>{durText(m.minutes * 60)}</span>
					<span className="muted">{T.share}</span><span>{Math.round((m.xp / (all || 1)) * 100)}%</span>
					<span className="muted">{T.vsQueue}</span><span className={vs >= 0.05 ? 'good' : vs <= -0.05 ? 'warn' : ''}>{`${vs >= 0 ? '+' : '−'}${Math.round(Math.abs(vs) * 100)}%`}</span>
				</div>
			</div>
			<div className="map-skill-list">
				<div className="lv-dh">{T.mapSkills}</div>
				{skills.map(([id, v], k) => (
					<div key={id} className="map-skill" style={{ '--i': k } as CSSProperties}>
						<SkillName id={id} />
						<span className="xp-bar"><i style={{ transform: `scaleX(${v / top})`, background: colorOf(id) }} /></span>
						<span><Xp value={rateOf(v)}>{fmt(rateOf(v))}</Xp></span>
						<span><Xp value={v} /></span>
						<span className="muted">{Math.round((v / (m.xp || 1)) * 100)}%</span>
					</div>
				))}
			</div>
		</div>
	);
};

