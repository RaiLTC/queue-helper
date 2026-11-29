import { useEffect, useRef, useState } from 'react';
import { TEXT } from '../../text.js';
import { type Store, type View, useStore } from '../store.js';
import { Icon, type IconName } from './Icon.js';

type Props = { store: Store, version: string, view: View, unread: boolean, onView: (view: View) => void, onClose: () => void, onCharacter: (id: number) => void };

/** The character picker, beside the version (as 7K Score Tracker has it): the one shown, and a menu of the others,
 *  the game's first. Shown with two or more characters. */
const CharacterPicker = ({ store, onPick }: { store: Store, onPick: (id: number) => void }) => {
	const characters = useStore(store, (s) => s.characters);
	const picked = useStore(store, (s) => s.characterId);
	const [open, setOpen] = useState(false);
	const box = useRef<HTMLDivElement>(null);
	// a click anywhere else closes it
	useEffect(() => {
		if (!open) return;
		const away = (e: PointerEvent) => { if (!box.current?.contains(e.composedPath()[0] as Node)) setOpen(false); };
		window.addEventListener('pointerdown', away, true);
		return () => window.removeEventListener('pointerdown', away, true);
	}, [open]);
	if (characters.length < 2) return null;
	const shown = characters.find((c) => (picked ? c.id === picked : c.inGame)) ?? characters[0]!;
	const name = (c: { id: number, name: string }) => c.name || TEXT.header.charUnknown(c.id);
	return (
		<div className="char" ref={box}>
			<button type="button" className="char-btn" aria-haspopup="menu" aria-expanded={open} title={TEXT.header.charPick} onClick={() => setOpen(!open)}>
				<span className="ellipsis">{name(shown)}</span><span className="muted">{TEXT.header.charGen(shown.generation)}</span>
				<span className="char-caret" aria-hidden="true"><Icon name="chevron" /></span>
			</button>
			{open && (
				<div className="char-menu" role="menu">
					{characters.map((c) => (
						<button key={c.id} type="button" role="menuitemradio" aria-checked={c.id === shown.id} onClick={() => { setOpen(false); if (c.id !== shown.id) onPick(c.id); }}>
							<span className="ellipsis">{name(c)}</span>
							{c.inGame && <span className="char-now">{TEXT.header.charInGame}</span>}
							<span className="muted">{TEXT.header.charGen(c.generation)}</span>
						</button>
					))}
				</div>
			)}
		</div>
	);
};

const HeaderButton = ({ icon, label, on, dot, onClick }: { icon: IconName, label: string, on?: boolean, dot?: boolean, onClick: () => void }) => (
	<button type="button" className={on ? 'icon-btn on' : 'icon-btn'} aria-label={dot ? `${label} (${TEXT.header.unread})` : label} aria-pressed={on} title={label} onClick={onClick}>
		<Icon name={icon} />
		{dot && <span className="dot" aria-hidden="true" />}
	</button>
);

export const Header = ({ store, version, view, unread, onView, onClose, onCharacter }: Props) => (
	<header className="head">
		<span className="title">{TEXT.name}</span>
		<span className="muted">v{version}</span>
		<CharacterPicker store={store} onPick={onCharacter} />
		<span className="muted head-keys">{TEXT.shortcut}</span>
		<HeaderButton icon="news" label={TEXT.header.whatsNew} on={view === 'whatsnew'} dot={unread} onClick={() => onView(view === 'whatsnew' ? 'overview' : 'whatsnew')} />
		<HeaderButton icon="settings" label={TEXT.header.settings} on={view === 'settings'} onClick={() => onView(view === 'settings' ? 'overview' : 'settings')} />
		<span className="head-sep" />
		<HeaderButton icon="close" label={TEXT.close} onClick={onClose} />
	</header>
);
