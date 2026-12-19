<script>
	// One field of a record, drawn from its lexicon: a text, a choice, a number, a picture, a list of lines, or a
	// list of parts (tracks, sections, translations), each part being fields again.
	import Field from './Field.svelte';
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
	let sending = $state(false);
	/** A picture just chosen, shown from this computer: the account serves it once a record names it. */
	let chosen = $state('');
	let failed = $state('');

	async function choose(/** @type {Event} */ event) {
		const file = /** @type {HTMLInputElement} */ (event.target).files?.[0];
		if (!file) return;
		sending = true;
		failed = '';
		try {
			onchange(await upload(file));
			chosen = URL.createObjectURL(file);
		} catch (e) {
			failed = /** @type {Error} */ (e).message;
		}
		sending = false;
	}
	const move = (/** @type {number} */ i, /** @type {number} */ by) => {
		const list = [...(value ?? [])];
		[list[i], list[i + by]] = [list[i + by], list[i]];
		onchange(list);
	};
</script>

{#if def?.type === 'object'}
	<fieldset>
		<legend>{label(name)}</legend>
		{#if def.description}<p class="hint">{def.description}</p>{/if}
		{#each Object.entries(def.properties ?? {}) as [key, sub] (key)}
			<Field name={key} schema={sub} {lexicon} value={value?.[key]} {upload} {picture} required={def.required?.includes(key)} onchange={(v) => onchange({ ...(value ?? {}), [key]: v })} />
		{/each}
	</fieldset>
{:else if schema.type === 'array' && !lines}
	<fieldset class="list">
		<legend>{label(name)}</legend>
		{#if schema.description}<p class="hint">{schema.description}</p>{/if}
		{#each value ?? [] as entry, i (i)}
			<div class="entry">
				<Field name={`${label(name)} ${i + 1}`} schema={schema.items} {lexicon} value={entry} {upload} {picture} onchange={(v) => onchange((value ?? []).map((/** @type {any} */ e, /** @type {number} */ j) => (j === i ? v : e)))} />
				<div class="tools">
					<button type="button" disabled={i === 0} onclick={() => move(i, -1)} aria-label="Move up">↑</button>
					<button type="button" disabled={i === (value?.length ?? 0) - 1} onclick={() => move(i, 1)} aria-label="Move down">↓</button>
					<button type="button" onclick={() => onchange((value ?? []).filter((/** @type {any} */ _, /** @type {number} */ j) => j !== i))}>Remove</button>
				</div>
			</div>
		{/each}
		<button type="button" onclick={() => onchange([...(value ?? []), {}])}>Add</button>
	</fieldset>
{:else}
	<div class="field">
		<label for={id}>{label(name)}{required ? ' *' : ''}</label>
		{#if lines}
			<textarea {id} rows="3" value={(value ?? []).join('\n')} oninput={(e) => onchange(e.currentTarget.value.split('\n').map((l) => l.trim()).filter(Boolean))}></textarea>
			<p class="hint">{schema.description} One per line.</p>
		{:else if schema.type === 'blob'}
			{#if value}<img src={chosen || picture(value)} alt="" />{/if}
			<input {id} type="file" accept={schema.accept?.join(',')} onchange={choose} disabled={sending} />
			{#if value}<button type="button" onclick={() => ((chosen = ''), onchange(undefined))}>Remove the picture</button>{/if}
			{#if sending}<p class="hint">Sending…</p>{/if}
			{#if failed}<p class="problem">{failed}</p>{/if}
			{#if schema.description}<p class="hint">{schema.description}</p>{/if}
		{:else if schema.type === 'boolean'}
			<input {id} type="checkbox" checked={Boolean(value)} onchange={(e) => onchange(e.currentTarget.checked)} />
			{#if schema.description}<p class="hint">{schema.description}</p>{/if}
		{:else if schema.type === 'integer'}
			<input {id} type="number" min={schema.minimum} max={schema.maximum} value={value ?? ''} oninput={(e) => onchange(e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value))} />
			{#if schema.description}<p class="hint">{schema.description}</p>{/if}
		{:else if schema.knownValues}
			<select {id} value={value ?? ''} onchange={(e) => onchange(e.currentTarget.value || undefined)}>
				<option value="">—</option>
				{#each schema.knownValues as option (option)}<option value={option}>{option}</option>{/each}
			</select>
			{#if schema.description}<p class="hint">{schema.description}</p>{/if}
		{:else if long(schema)}
			<textarea {id} rows="6" value={value ?? ''} oninput={(e) => onchange(e.currentTarget.value)}></textarea>
			{#if schema.description}<p class="hint">{schema.description}</p>{/if}
		{:else}
			<input {id} type={schema.format === 'uri' ? 'url' : 'text'} value={value ?? ''} {required} oninput={(e) => onchange(e.currentTarget.value)} />
			{#if schema.description}<p class="hint">{schema.description}</p>{/if}
		{/if}
	</div>
{/if}
