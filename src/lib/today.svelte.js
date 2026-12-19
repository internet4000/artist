// The day it is, for the pages that show dates: the build's day while the page is prerendered and hydrated (so that
// both agree), then the visitor's own. A site not published for a while still shows a past concert as past.
import { localDay } from './content.js';

/** @param {() => string} built The build's day (the layout's `today`). */
export function today(built) {
	let day = $state(built());
	$effect(() => {
		day = localDay();
	});
	return {
		get value() {
			return day;
		},
	};
}
