<script>
	// One field of a record, drawn from its lexicon: a text, a choice, a number, a picture, a list of lines, or a
	// list of parts (tracks, sections, translations), each part being fields again.
	import Field from './Field.svelte';
	import Icon from '../Icon.svelte';
	import { label, long, refOf } from './schema.js';

	/**
	 * @type {{ name: string, schema: Record<string, any>, lexicon: Record<string, any>, value: any, upload: (file: File) => Promise<any>,
	 *   picture: (blob: any) => string, required?: boolean, onchange: (value: any) => void }}
	 */
	let { name, schema, lexicon, value, upload, picture, required = false, onchange } = $props();
	const id = $props.id();
	const def = $derived(schema.type === 'ref' ? refOf(lexicon, schema.ref) : schema);
	const item = $derived(schema.type === 'array' ? (schema.items.type === 'ref' ? refOf(lexicon, schema.items.ref) : schema.items) : null);
	const lines = $derived(schema.type === 'array' && item?.type === 'string');
	const hint = $derived(schema.description || def?.description || '');
	let sending = $state(false);
	let failed = $state('');

	async function choose(/** @type {Event} */ event) {
		const input = /** @type {HTMLInputElement} */ (event.target);
		const file = input.files?.[0];
		if (!file) return;
		sending = true;
		failed = '';
		try {
			onchange(await upload(file));
		} catch (e) {
			failed = /** @type {Error} */ (e).message;
		}
		sending = false;
		input.value = '';
	}
	const move = (/** @type {number} */ i, /** @type {number} */ by) => {
		const list = [...(value ?? [])];
		[list[i], list[i + by]] = [list[i + by], list[i]];
		onchange(list);
	};
	/** An entry's name in its list: its title, its language or its name, else its number. */
	const entryName = (/** @type {any} */ entry, /** @type {number} */ i) => entry?.title || entry?.lang || entry?.name || `${i + 1}`;
</script>

{#if def?.type === 'object'}
	<fieldset>
		<legend>{label(name)}</legend>
		{#if hint}<p data-hint>{hint}</p>{/if}
		{#each Object.entries(def.properties ?? {}) as [key, sub] (key)}
			<Field name={key} schema={sub} {lexicon} value={value?.[key]} {upload} {picture} required={def.required?.includes(key)} onchange={(v) => onchange({ ...(value ?? {}), [key]: v })} />
		{/each}
	</fieldset>
{:else if schema.type === 'array' && !lines}
	<fieldset data-list>
		<legend>{label(name)}{#if value?.length}<small>{value.length}</small>{/if}</legend>
		{#if hint}<p data-hint>{hint}</p>{/if}
		{#each value ?? [] as entry, i (i)}
			<div data-entry>
				<details open={!entry || Object.keys(entry).length === 0}>
					<summary>{entryName(entry, i)}</summary>
					{#if item?.type === 'object'}
						{#each Object.entries(item.properties ?? {}) as [key, sub] (key)}
							<Field name={key} schema={sub} {lexicon} value={entry?.[key]} {upload} {picture} required={item.required?.includes(key)} onchange={(v) => onchange((value ?? []).map((/** @type {any} */ e, /** @type {number} */ j) => (j === i ? { ...(e ?? {}), [key]: v } : e)))} />
						{/each}
					{:else}
						<Field name={`${label(name)} ${i + 1}`} schema={schema.items} {lexicon} value={entry} {upload} {picture} onchange={(v) => onchange((value ?? []).map((/** @type {any} */ e, /** @type {number} */ j) => (j === i ? v : e)))} />
					{/if}
				</details>
				<span data-tools>
					<button type="button" data-icon disabled={i === 0} onclick={() => move(i, -1)} aria-label={`Move ${entryName(entry, i)} up`}><Icon name="up" /></button>
					<button type="button" data-icon disabled={i === (value?.length ?? 0) - 1} onclick={() => move(i, 1)} aria-label={`Move ${entryName(entry, i)} down`}><Icon name="down" /></button>
					<button type="button" data-icon data-danger onclick={() => onchange((value ?? []).filter((/** @type {any} */ _, /** @type {number} */ j) => j !== i))} aria-label={`Remove ${entryName(entry, i)}`}><Icon name="trash" /></button>
				</span>
			</div>
		{/each}
		<button type="button" data-add onclick={() => onchange([...(value ?? []), {}])}><Icon name="plus" /><span>Add</span></button>
	</fieldset>
{:else if schema.type === 'blob'}
	<div data-field data-picture>
		<span data-label>{label(name)}{required ? ' *' : ''}</span>
		<div>
			{#if value}<img src={picture(value)} alt="" />{:else}<span data-blank aria-hidden="true"><Icon name="image" /></span>{/if}
			<div>
				<label for={id} data-button>{sending ? 'Sending…' : value ? 'Change' : 'Choose a picture'}</label>
				<input {id} type="file" accept={schema.accept?.join(',')} onchange={choose} disabled={sending} data-hidden />
				{#if value}<button type="button" onclick={() => onchange(undefined)}>Remove</button>{/if}
			</div>
		</div>
		{#if failed}<p role="alert" data-problem>{failed}</p>{/if}
		{#if hint}<p data-hint>{hint} JPEG, PNG, WebP, GIF or AVIF, under 5 MB.</p>{/if}
	</div>
{:else if schema.type === 'boolean'}
	<div data-field data-check>
		<input {id} type="checkbox" checked={Boolean(value)} onchange={(e) => onchange(e.currentTarget.checked)} />
		<label for={id}>{label(name)}</label>
		{#if hint}<p data-hint>{hint}</p>{/if}
	</div>
{:else}
	<div data-field>
		<label for={id}>{label(name)}{required ? ' *' : ''}</label>
		{#if lines}
			<textarea {id} rows="3" value={(value ?? []).join('\n')} oninput={(e) => onchange(e.currentTarget.value.split('\n').map((l) => l.trim()).filter(Boolean))}></textarea>
			<p data-hint>{hint} One per line.</p>
		{:else if schema.type === 'integer'}
			<input {id} type="number" inputmode="numeric" min={schema.minimum} max={schema.maximum} value={value ?? ''} oninput={(e) => onchange(e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value))} />
			{#if hint}<p data-hint>{hint}</p>{/if}
		{:else if schema.knownValues}
			<select {id} value={value ?? ''} onchange={(e) => onchange(e.currentTarget.value || undefined)}>
				<option value="">—</option>
				{#each schema.knownValues as option (option)}<option value={option}>{option}</option>{/each}
			</select>
			{#if hint}<p data-hint>{hint}</p>{/if}
		{:else if long(schema)}
			<textarea {id} rows="6" value={value ?? ''} oninput={(e) => onchange(e.currentTarget.value)}></textarea>
			{#if hint}<p data-hint>{hint}</p>{/if}
		{:else}
			<input {id} type={schema.format === 'uri' ? 'url' : 'text'} value={value ?? ''} {required} oninput={(e) => onchange(e.currentTarget.value)} />
			{#if hint}<p data-hint>{hint}</p>{/if}
		{/if}
	</div>
{/if}
