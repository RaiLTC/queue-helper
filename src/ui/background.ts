// A map's background behind a row (Queue Forecast, the XP page's maps): blurred and small, from core/backgrounds.js.
// The row gets the class `has-bg` and the image as `--bg` once it's ready; styles.css dims it and adds the gloss.

import { type CSSProperties, useEffect, useState } from 'react';
import { backgroundOf } from '../core/backgrounds.js';
import { type Store, useStore } from './store.js';

/** A map's blurred background once it's baked: null until then, when it has none, or with Map backgrounds off. */
export const useBackground = (store: Store, beatmapId: number | undefined): string | null => {
	const on = useStore(store, (s) => s.settings.mapBackgrounds);
	const [url, setUrl] = useState<string | null>(null);
	useEffect(() => {
		if (!on || !beatmapId) { setUrl(null); return; }
		let live = true;
		void backgroundOf(beatmapId).then((u: string | null) => { if (live) setUrl(u); });
		return () => { live = false; };
	}, [beatmapId, on]);
	return url;
};

/** The class and style that put `url` behind a row. */
export const backdrop = (url: string | null, className: string): { className: string, style?: CSSProperties } =>
	(url ? { className: `${className} has-bg`, style: { '--bg': `url("${url}")` } as CSSProperties } : { className });
