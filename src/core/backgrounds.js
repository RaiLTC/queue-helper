// Map backgrounds for the Queue Forecast, blurred and small.
//
// The queue's beatmaps are the game's own objects, and each can find its background itself (getBackgroundUri: the
// desktop app's maps folder, the browser's beatmap storage, or the server for a map not downloaded). Reading the
// queue remembers that lookup per map; the first time a map's row asks, its background is loaded once, scaled down
// to a thumbnail with the blur baked in (decoded off the main thread by createImageBitmap), and kept for the
// session. A full 1080p image never reaches the window, and the blur costs nothing on screen.

/** How wide a baked background is: a row is about 600px wide, and blurred this hard it needs little detail. */
const WIDTH = 480;
const BLUR = 2.5;
/** Backgrounds baked at once, so a long queue doesn't load every image together. */
const AT_ONCE = 2;

/** @type {Map<number, () => Promise<string | undefined>>} */
const sources = new Map();
/** @type {Map<number, Promise<string | null>>} */
const baked = new Map();
/** @type {string[]} */
const made = [];

/** Remembers how to find a map's background (the game's getBackgroundUri, bound to its beatmap). */
export const rememberBackground = (beatmapId, find) => {
	if (typeof find === 'function' && !sources.has(beatmapId)) sources.set(beatmapId, find);
};

let running = 0;
/** @type {(() => void)[]} */
const waiting = [];
const slot = () => (running < AT_ONCE ? (running++, Promise.resolve()) : new Promise((go) => waiting.push(() => { running++; go(); })));
const free = () => { running--; waiting.shift()?.(); };

const bake = async (url) => {
	const res = await fetch(url);
	if (!res.ok) return null;
	const blob = await res.blob();
	const bitmap = await createImageBitmap(blob, { resizeWidth: WIDTH, resizeQuality: 'medium' });
	const { width: w, height: h } = bitmap;
	const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
	const g = canvas.getContext('2d');
	if (!g) { bitmap.close(); return null; }
	// drawn a little larger than the canvas, so the blur doesn't fade the edges to transparent
	g.filter = `blur(${BLUR}px)`;
	g.drawImage(bitmap, -BLUR * 2, -BLUR * 2, w + BLUR * 4, h + BLUR * 4);
	bitmap.close();
	const out = 'convertToBlob' in canvas
		? await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.75 })
		: await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.75));
	if (!out) return null;
	const mine = URL.createObjectURL(out);
	made.push(mine);
	return mine;
};

/** A map's blurred background as a URL, or null when it has none (or it couldn't be read). Loaded once. */
export const backgroundOf = (beatmapId) => {
	let p = baked.get(beatmapId);
	if (p) return p;
	const find = sources.get(beatmapId);
	if (!find) return Promise.resolve(null);
	p = (async () => {
		await slot();
		let url;
		try {
			url = await find();
			return url ? await bake(url) : null;
		} catch {
			return null;
		} finally {
			// the game makes a fresh blob URL for a stored file each time it's asked: it's ours to free
			if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
			free();
		}
	})();
	baked.set(beatmapId, p);
	return p;
};

/** Frees every baked background (the add-on is closing for good). */
export const releaseBackgrounds = () => {
	for (const url of made.splice(0)) URL.revokeObjectURL(url);
	baked.clear();
	sources.clear();
};
