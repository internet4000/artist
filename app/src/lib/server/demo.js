// The package's demo content (../src/content) as an account's records: the profile at /@demo.test/. A handle ending
// in .test can never be a real one, so this shows nobody's data but the demo's: for trying the app, and its tests.
import { NS } from '@internet4000/artist/atproto';
import { recordsOf } from '@internet4000/artist/records';
import options from '../../../../artist.config.js';

export const DEMO = 'demo.test';
const files = import.meta.glob('../../../../src/content/**/*.json', { eager: true, import: 'default' });
const did = 'did:web:demo.test';

/** @returns {import('@internet4000/artist/atproto').Account} */
export function demoAccount() {
	const drafts = recordsOf(
		Object.fromEntries(Object.entries(files).map(([path, data]) => [path.replace(/^.*\/content\//, './content/'), data])),
		{ ...options, sections: ['music', 'dates', 'about', 'contact'] },
	);
	const of = (/** @type {string} */ type) => drafts.filter((d) => d.type === type).map((d) => ({ uri: `at://${did}/${NS}.${type}/${d.key}`, cid: '', value: d.value }));
	return {
		did,
		handle: DEMO,
		pds: '',
		profile: drafts.find((d) => d.type === 'profile')?.value ?? null,
		// A musician's profile: the package's example works (pictures it has as files only) stay out.
		records: { work: of('work'), artwork: [], media: of('media'), event: of('event'), project: of('project'), person: of('person'), page: of('page'), press: [] },
	};
}
