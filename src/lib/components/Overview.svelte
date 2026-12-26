<script lang="ts">
  import type { PatientRecord } from '../record'
  import { currentMedications, formatDate, groupLabs, readingText, recordedVitals } from '../records'
  import Empty from './Empty.svelte'
  import Icon from './Icon.svelte'
  import LabStatus from './LabStatus.svelte'
  import Loader from './Loader.svelte'

  export let record: PatientRecord
</script>

<section aria-labelledby="latest-vitals">
  <div class="mb-3 flex items-baseline justify-between">
    <h2 id="latest-vitals" class="text-xl font-bold">Latest vitals</h2>
    <a href="#vitals" class="py-2 font-medium text-brand hover:underline">See trends</a>
  </div>
  <Loader part={record.vitals} what="vitals" rows={1} let:data={vitals}>
    {@const available = recordedVitals(vitals)}
    {#if available.length}
      <ul class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {#each available as vital (vital.id)}
          <li>
            <a href="#vitals/{vital.id}" class="card block h-full p-4 transition-colors hover:border-brand">
              <span class="block text-sm font-medium text-muted">{vital.title}</span>
              <span class="mt-1 block text-2xl font-bold tracking-tight">{readingText(vital.readings[0])}</span>
              <span class="block text-sm text-muted">{vital.unit}</span>
              <span class="mt-2 block text-sm text-muted">{formatDate(vital.readings[0].date)}</span>
            </a>
          </li>
        {/each}
      </ul>
    {:else}
      <Empty>You have no vitals on record.</Empty>
    {/if}
  </Loader>
</section>

<div class="mt-8 grid gap-8 md:grid-cols-2">
  <section aria-labelledby="current-medications">
    <div class="mb-3 flex items-baseline justify-between">
      <h2 id="current-medications" class="text-xl font-bold">Current medications</h2>
      <a href="#medications" class="py-2 font-medium text-brand hover:underline">See all</a>
    </div>
    <Loader part={record.medications} what="medications" rows={2} let:data={medications}>
      {@const current = currentMedications(medications)}
      {#if current.length}
        <ul class="card divide-y divide-line">
          {#each current.slice(0, 4) as medication}
            <li class="flex gap-3 p-4"><span class="mt-0.5 text-brand"><Icon name="pill" /></span>
              <span><span class="block font-semibold">{medication.name}</span>
                {#if medication.instructions}<span class="block text-sm text-muted">{medication.instructions}</span>{/if}</span>
            </li>
          {/each}
          {#if current.length > 4}<li class="p-4 text-sm text-muted">And {current.length - 4} more</li>{/if}
        </ul>
      {:else}
        <Empty>You have no current medications on record.</Empty>
      {/if}
    </Loader>
  </section>

  <section aria-labelledby="recent-labs">
    <div class="mb-3 flex items-baseline justify-between">
      <h2 id="recent-labs" class="text-xl font-bold">Recent lab results</h2>
      <a href="#labs" class="py-2 font-medium text-brand hover:underline">See all</a>
    </div>
    <Loader part={record.labs} what="lab results" rows={2} let:data={labs}>
      {@const groups = groupLabs(labs)}
      {#if groups.length}
        <ul class="card divide-y divide-line">
          {#each groups.slice(0, 4) as { name, latest } (name)}
            <li class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4">
              <span><span class="block font-semibold">{name}</span><span class="block text-sm text-muted">{formatDate(latest.date)}</span></span>
              <span class="flex items-center gap-2"><LabStatus status={latest.status} /><span class="font-semibold">{latest.result}</span></span>
            </li>
          {/each}
        </ul>
      {:else}
        <Empty>You have no lab results on record.</Empty>
      {/if}
    </Loader>
  </section>
</div>
