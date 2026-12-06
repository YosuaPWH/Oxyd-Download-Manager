<script lang="ts">
  import { api, errorMessage } from "../lib/api";
  import * as fmt from "../lib/format";
  import { t } from "../lib/i18n.svelte";
  import { app } from "../lib/store.svelte";
  import { MAIN_QUEUE, type PlaylistProbe } from "../lib/types";
  import Modal from "./Modal.svelte";

  let { probe, onclose }: { probe: PlaylistProbe; onclose: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let selected = $state<Record<string, boolean>>(
    Object.fromEntries(probe.entries.map((e) => [e.id, true])),
  );
  let preset = $state("1080");
  let dir = $state(app.settings?.downloadDir ?? "");
  let queue = $state(app.queue ?? MAIN_QUEUE);
  let subfolder = $state(true);
  let numbered = $state(true);
  let busy = $state(false);
  let error = $state<string | null>(null);

  const chosen = $derived(probe.entries.filter((e) => selected[e.id]));
  const allPicked = $derived(probe.entries.length > 0 && chosen.length === probe.entries.length);

  function toggleAll() {
    const next = !allPicked;
    selected = Object.fromEntries(probe.entries.map((e) => [e.id, next]));
  }

  async function browse() {
    const picked = await api.pickFolder(dir || null);
    if (picked) dir = picked;
  }

  async function submit(start: boolean) {
    if (!chosen.length) return;
    busy = true;
    error = null;
    try {
      const count = await api.addPlaylist({
        title: probe.title,
        entries: chosen,
        preset,
        dir: dir.trim() || null,
        queue,
        start,
        subfolder,
        numbered,
      });
      app.notice = `${count} ${t("pl.added")}`;
      onclose();
    } catch (e) {
      error = errorMessage(e);
    } finally {
      busy = false;
    }
  }
</script>

<Modal title={t("pl.title")} {onclose} width={580}>
  <div class="stack">
    <div class="head">
      <strong class="ellipsis">{probe.title}</strong>
      {#if probe.uploader}<span class="muted">{probe.uploader}</span>{/if}
    </div>

    <div class="controls">
      <label class="field-col">
        <span class="label">{t("pl.preset")}</span>
        <select bind:value={preset}>
          <option value="best">{t("pl.best")}</option>
          <option value="1080">1080p</option>
          <option value="720">720p</option>
          <option value="480">480p</option>
          <option value="360">360p</option>
          <option value="audio">{t("pl.audio")}</option>
          <option value="mp3">{t("pl.mp3")}</option>
        </select>
      </label>
      {#if app.queues.length > 1}
        <label class="field-col">
          <span class="label">{t("queue.label")}</span>
          <select bind:value={queue}>
            {#each app.queues as q (q.id)}
              <option value={q.id}>{q.name || t("queue.main")}</option>
            {/each}
          </select>
        </label>
      {/if}
    </div>

    <div>
      <span class="label">{t("new.folder")}</span>
      <div class="row">
        <input class="grow" bind:value={dir} />
        <button type="button" onclick={browse}>{t("new.browse")}</button>
      </div>
    </div>

    <div class="checks">
      <label class="chk"><input type="checkbox" bind:checked={subfolder} />{t("pl.subfolder")}</label>
      <label class="chk"><input type="checkbox" bind:checked={numbered} />{t("pl.numbered")}</label>
    </div>

    <div class="list-head">
      <label class="chk">
        <input type="checkbox" checked={allPicked} onchange={toggleAll} />
        <span class="num">{chosen.length}/{probe.entries.length}</span> {t("pl.selected")}
      </label>
    </div>

    <div class="entries">
      {#each probe.entries as entry, i (entry.id)}
        <label class="entry">
          <input type="checkbox" bind:checked={selected[entry.id]} />
          <span class="num faint idx">{String(i + 1).padStart(2, "0")}</span>
          <span class="ellipsis grow">{entry.title}</span>
          {#if entry.duration}
            <span class="num faint">{fmt.duration(Math.round(entry.duration))}</span>
          {/if}
        </label>
      {/each}
    </div>

    {#if error}<div class="errbox" role="alert">{error}</div>{/if}
  </div>

  {#snippet footer()}
    <button onclick={onclose}>{t("new.cancel")}</button>
    <button onclick={() => submit(false)} disabled={busy || !chosen.length}>{t("new.later")}</button>
    <button class="primary" onclick={() => submit(true)} disabled={busy || !chosen.length}>{t("new.start")}</button>
  {/snippet}
</Modal>

<style>
  .stack { display: flex; flex-direction: column; gap: 12px; }
  .head { display: flex; flex-direction: column; gap: 2px; }
  .head strong { font-size: 15px; }
  .controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
  .field-col { display: flex; flex-direction: column; gap: 4px; }
  .label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 4px; }
  .row { display: flex; gap: 8px; align-items: center; }
  .grow { flex: 1; min-width: 0; }
  .checks { display: flex; flex-wrap: wrap; gap: 8px 16px; }
  .chk { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; cursor: pointer; }
  .list-head { display: flex; justify-content: space-between; align-items: center; padding-top: 2px; }
  .entries {
    max-height: 220px;
    overflow: auto;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    background: var(--raised);
  }
  .entry {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--rule);
    cursor: pointer;
  }
  .entry:last-child { border-bottom: 0; }
  .entry:hover { background: var(--hover); }
  .idx { min-width: 24px; }
  .errbox { padding: 8px 12px; border-radius: var(--radius); background: var(--neg-bg); color: var(--negative); }
</style>
