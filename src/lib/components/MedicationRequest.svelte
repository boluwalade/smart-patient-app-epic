<script lang="ts">
  import type { MedicationRequest } from 'fhir/r4'
  import type { Session } from '../auth'
  import { search } from '../fhir'
  import { formatDate, medicationRows } from '../records'
  import Section from './Section.svelte'

  export let session: Session
  export let onExpired: () => void

  const load = async () => medicationRows(await search<MedicationRequest>(session, 'MedicationRequest'))
</script>

<Section title="Medications" what="medications" {load} {onExpired} let:data={medications}>
  {#if medications.length}
    <div class="overflow-x-auto">
      <table class="w-full text-left">
        <thead>
          <tr class="border-b"><th class="py-2 pr-4">Medication</th><th class="py-2 pr-4">Status</th><th class="py-2">Start</th></tr>
        </thead>
        <tbody>
          {#each medications as medication}
            <tr class="hover:bg-gray-100">
              <td class="py-2 pr-4">{medication.name}</td>
              <td class="py-2 pr-4">{medication.status}</td>
              <td class="py-2">{formatDate(medication.date)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <p class="text-gray-600">No medications on record.</p>
  {/if}
</Section>
