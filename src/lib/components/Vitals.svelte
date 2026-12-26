<script lang="ts">
  import type { PatientRecord } from '../record'
  import { formatDateTime, readingText, recordedVitals, type Vital } from '../records'
  import Empty from './Empty.svelte'
  import Loader from './Loader.svelte'
  import VitalChart from './VitalChart.svelte'

  export let record: PatientRecord
  export let selected: string

  const PERIODS = [
    { id: 'month', label: 'Last month', days: 31 },
    { id: 'year', label: 'Last year', days: 366 },
    { id: 'all', label: 'All', days: Infinity },
  ]
  const PAGE = 10
  let chosen = ''
  let rows = PAGE

  const pick = (available: Vital[], id: string): Vital | undefined =>
    available.find((option) => option.id === id) ?? available[0]

  const within = (vital: Vital, id: string) => {
    const days = PERIODS.find((period) => period.id === id)!.days
    return vital.readings.filter((reading) => Date.now() - Date.parse(reading.date) <= days * 86_400_000)
  }
  // Starts with the shortest period that has something to show
  const defaultPeriod = (vital: Vital) => PERIODS.find((period) => within(vital, period.id).length > 1)?.id ?? 'all'

  const choose = (period: string) => {
    chosen = period
    rows = PAGE
  }
  const reset = (_selected: string) => {
    chosen = ''
    rows = PAGE
  }
  $: reset(selected)
</script>

<Loader part={record.vitals} what="vitals" let:data={vitals}>
  {@const available = recordedVitals(vitals)}
  {@const vital = pick(available, selected)}
  {#if !vital}
    <Empty>You have no vitals on record.</Empty>
  {:else}
    {@const period = chosen || defaultPeriod(vital)}
    {@const readings = within(vital, period)}
    <nav aria-label="Vitals" class="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 py-1">
      {#each available as option (option.id)}
        <a
          href="#vitals/{option.id}"
          aria-current={option === vital ? 'page' : undefined}
          class="flex min-h-11 items-center whitespace-nowrap rounded-full border px-4 font-medium {option === vital
            ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:bg-brand-soft'}"
        >{option.title}</a>
      {/each}
    </nav>

    <section class="card p-5" aria-label={vital.title}>
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="text-sm text-muted">Latest reading</p>
          <p class="text-4xl font-bold tracking-tight">
            {readingText(vital.readings[0])} <span class="text-lg font-medium text-muted">{vital.unit}</span>
          </p>
          <p class="text-sm text-muted">{formatDateTime(vital.readings[0].date)}</p>
        </div>
        <div role="group" aria-label="Period" class="flex rounded-xl bg-canvas p-1">
          {#each PERIODS as option (option.id)}
            <button
              on:click={() => choose(option.id)}
              aria-pressed={option.id === period}
              class="min-h-11 rounded-lg px-3 text-sm font-medium {option.id === period ? 'bg-white shadow-sm' : 'text-muted hover:text-ink'}"
            >{option.label}</button>
          {/each}
        </div>
      </div>
      <div class="mt-5">
        {#if readings.length > 1}
          <VitalChart {vital} {readings} />
        {:else}
          <p class="rounded-xl bg-canvas p-6 text-muted">
            {readings.length ? 'There is only one reading in this period, so there is no trend to show.' : 'There are no readings in this period.'}
          </p>
        {/if}
      </div>
    </section>

    {#if readings.length}
      <h2 class="mb-3 mt-8 text-xl font-bold">All readings</h2>
      <div class="card overflow-hidden">
        <table class="w-full text-left">
          <thead class="border-b border-line text-sm text-muted">
            <tr><th class="px-5 py-3 font-medium">Date</th><th class="px-5 py-3 text-right font-medium">{vital.title} ({vital.unit})</th></tr>
          </thead>
          <tbody class="divide-y divide-line">
            {#each readings.slice(0, rows) as reading}
              <tr><td class="px-5 py-3">{formatDateTime(reading.date)}</td><td class="px-5 py-3 text-right font-semibold tabular-nums">{readingText(reading)}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
      {#if readings.length > rows}
        <button on:click={() => (rows += 20)} class="btn-quiet mt-4">Show more ({readings.length - rows} left)</button>
      {/if}
    {/if}
  {/if}
</Loader>
