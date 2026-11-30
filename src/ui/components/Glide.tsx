// A number shown through `format` that glides quickly to each new value, as the graph's hovered time moves.

import { useCountUp } from '../motion.js';

export const Glide = ({ value, format, animate }: { value: number, format: (v: number) => string, animate: boolean }) =>
	<>{format(useCountUp(value, animate, 160, false))}</>;
