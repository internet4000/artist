<script>
	// Logging in with an atproto account (a Bluesky handle works): the account's own server asks for the password,
	// then brings the person back to the editor. `state`: what to do once back (follow someone).
	import { signIn } from './oauth.js';

	/** @type {{ title?: string, intro?: string, state?: string }} */
	let { title = 'Log in', intro = 'With your Bluesky handle, or any atproto account. What you write stays in your account.', state: after = '' } = $props();
	let handle = $state('');
	let failed = $state('');
	let going = $state(false);

	async function start(/** @type {SubmitEvent} */ event) {
		event.preventDefault();
		failed = '';
		going = true;
		try {
			await signIn(handle, after);
		} catch (e) {
			failed = /^\[|invalid|resolve/i.test(/** @type {Error} */ (e).message) ? `No account answers to “${handle.trim()}”. Check the handle: it looks like name.bsky.social, or a domain.` : /** @type {Error} */ (e).message;
			going = false;
		}
	}
</script>

<artist-login>
	<h1>{title}</h1>
	<p>{intro}</p>
	<form onsubmit={start}>
		<label for="handle">Your handle</label>
		<input id="handle" name="handle" bind:value={handle} placeholder="you.bsky.social" autocomplete="username" autocapitalize="none" spellcheck="false" required />
		<button type="submit" data-primary disabled={going}>{going ? 'Opening your account…' : 'Log in'}</button>
	</form>
	{#if failed}<p role="alert" data-problem>{failed}</p>{/if}
	<p data-hint>This app can only write its own records in your account (your profile, works, media, dates, projects, people, pages and follows) and upload pictures. It can't post, read your messages or see your password.</p>
</artist-login>
