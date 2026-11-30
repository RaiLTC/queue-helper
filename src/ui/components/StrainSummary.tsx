// The two lines under the gauge (or beside the bar): what happens next and where the look-ahead ends, or, while the
// graph is hovered, where you are at that moment. In a mode without a forecast: the stage's advice, and why there's
// no forecast. Always two single lines in a box of fixed size, so nothing moves or resizes.

import { TEXT } from '../../text.js';
import { durText, pctText } from '../format.js';
import { useCountUp } from '../motion.js';
import type { StrainView } from '../strainView.js';
import { endLine, headline } from '../summary.js';
import { stageName, zoneOf } from '../zones.js';

/** While the graph is hovered: where you are at that moment. The time, % and minutes glide as the mouse moves. */
const HoverLines = ({ t, bar, minutes, animate }: { t: number, bar: number, minutes: number, animate: boolean }) => {
	const tShown = useCountUp(t, animate, 160, false);
	const barShown = useCountUp(bar, animate, 160, false);
	const minShown = useCountUp(minutes, animate, 160, false);
	return (
		<div className="summary">
			<div className="summary-line">{TEXT.overview.hoverLine(durText(Math.round(tShown / 60) * 60))}<span style={{ color: zoneOf(bar).color }}>{pctText(barShown)}</span></div>
			<div className="muted">{TEXT.overview.hoverSub(stageName(bar), Math.round(minShown))}</div>
		</div>
	);
};

/** `animate`: the numbers glide as the hovered time moves. */
export const StrainSummary = ({ view, animate = false }: { view: StrainView, animate?: boolean }) => {
	const { forecast, ghost, hoverT } = view;
	let first, second;
	if (!forecast || !ghost) {
		first = TEXT.stages[zoneOf(view.bar).id]?.[1] ?? '';
		second = TEXT.overview.noForecastYet(view.noForecast ?? '');
	} else if (hoverT === null) {
		first = headline(forecast);
		second = endLine(forecast);
	} else {
		return <HoverLines t={hoverT} bar={ghost.sample.bar} minutes={ghost.sample.minutes} animate={animate} />;
	}
	return (
		<div className="summary">
			<div className="summary-line">{first}</div>
			<div className="muted">{second}</div>
		</div>
	);
};
