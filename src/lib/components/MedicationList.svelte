<script lang="ts">
  import { formatDate, type Medication } from '../records'

  export let medications: Medication[]
</script>

<ul class="card divide-y divide-line">
  {#each medications as medication}
    <li class="p-5">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 class="text-lg font-semibold">{medication.name}</h3>
        {#if medication.status !== 'active'}
          <span class="text-sm capitalize text-muted">{medication.status.replace('-', ' ')}</span>
        {/if}
      </div>
      {#if medication.instructions}<p class="mt-1">{medication.instructions}</p>{/if}
      <p class="mt-1 text-sm text-muted">
        {[medication.date && `${medication.started ? 'Started' : 'Prescribed'} ${formatDate(medication.date)}`, medication.prescriber && `By ${medication.prescriber}`].filter(Boolean).join(' · ')}
      </p>
    </li>
  {/each}
</ul>
