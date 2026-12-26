<script lang="ts">
  import type { PatientRecord } from '../record'
  import { formatDate, groupLabs } from '../records'
  import Empty from './Empty.svelte'
  import LabStatus from './LabStatus.svelte'
  import Loader from './Loader.svelte'

  export let record: PatientRecord
  let query = ''
</script>

<Loader part={record.labs} what="lab results" let:data={labs}>
  {@const groups = groupLabs(labs)}
  {@const shown = groups.filter((group) => group.name.toLowerCase().includes(query.trim().toLowerCase()))}
  {#if groups.length > 5}
    <label class="mb-4 block">
      <span class="mb-1 block font-medium">Find a test</span>
      <input type="search" bind:value={query} placeholder="For example, glucose" class="min-h-11 w-full rounded-xl border border-line bg-white px-4 sm:max-w-sm" />
    </label>
  {/if}
  {#if !groups.length}
    <Empty>You have no lab results on record.</Empty>
  {:else if !shown.length}
    <Empty>No test matches "{query}".</Empty>
  {:else}
    <ul class="card divide-y divide-line">
      {#each shown as { name, latest, earlier } (name)}
        <li class="p-5">
          <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div class="min-w-0">
              <h3 class="text-lg font-semibold">{name}</h3>
              <p class="text-sm text-muted">{formatDate(latest.date) || 'No date given'}</p>
            </div>
            <div class="sm:text-right">
              <div class="flex flex-wrap items-center gap-2 sm:justify-end">
                <LabStatus status={latest.status} />
                <span class="text-xl font-semibold">{latest.result}</span>
              </div>
              <p class="text-sm text-muted">{latest.range ? `Normal range: ${latest.range}` : 'No normal range given'}</p>
            </div>
          </div>
          {#if earlier.length}
            <details class="mt-2">
              <summary class="cursor-pointer rounded-lg py-2 font-medium text-brand">Earlier results ({earlier.length})</summary>
              <ul class="mt-1 space-y-2">
                {#each earlier as lab}
                  <li class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-canvas px-4 py-2">
                    <span class="text-muted">{formatDate(lab.date) || 'No date given'}</span>
                    <span class="flex items-center gap-2"><LabStatus status={lab.status} /><span class="font-medium">{lab.result}</span></span>
                  </li>
                {/each}
              </ul>
            </details>
          {/if}
        </li>
      {/each}
    </ul>
    <p class="mt-4 text-sm text-muted">A result outside its range is not always a problem. Ask your care team what yours means for you.</p>
  {/if}
</Loader>
