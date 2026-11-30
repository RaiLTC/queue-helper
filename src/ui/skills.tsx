// The skills as the window shows them: each one's name, colour and icon (XP page, Levels page).

import { MODES } from '../core/modes/index.js';
import { Icon, isIcon } from './components/Icon.js';

// the forecast engine is 4K only so far (see core/game.js SKILLS)
export const nameOf = (id: string) => MODES['4k']!.skillNames[id] ?? id;

// one colour per skill, for its icon and bar (the stage colours stay for strain). Picked to sit far apart from each
// other (OKLab) and to read on the cards
export const SKILL_COLORS: Record<string, string> = {
	accuracy: '#3b82f6', speed: '#ef4444', stamina: '#e8c147', jackspeed: '#ff66aa', coordination: '#f0883e', release: '#c084fc',
	reading: '#7dd3fc', consistency: '#a3e635', concentration: '#e5e7eb', speedjam: '#94a3b8', memory: '#22c55e',
};
export const colorOf = (id: string) => SKILL_COLORS[id] ?? '#8b8c96';
/** A skill's name with its icon in its colour. */
export const SkillName = ({ id }: { id: string }) => (
	<span className="skill-name">{isIcon(id) && <span className="skill-icon" style={{ color: colorOf(id) }}><Icon name={id} /></span>}<span className="ellipsis">{nameOf(id)}</span></span>
);
/** A skill's icon alone, in its colour. */
export const SkillIcon = ({ id }: { id: string }) => (isIcon(id) ? <span className="skill-icon" style={{ color: colorOf(id) }}><Icon name={id} /></span> : null);
