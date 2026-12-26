<script lang="ts">
  import type { PatientRecord } from '../record'
  import { currentMedications, otherMedications } from '../records'
  import Empty from './Empty.svelte'
  import Loader from './Loader.svelte'
  import MedicationList from './MedicationList.svelte'

  export let record: PatientRecord
</script>

<Loader part={record.medications} what="medications" let:data={medications}>
  {@const current = currentMedications(medications)}
  {@const others = otherMedications(medications)}
  {#if current.length}
    <MedicationList medications={current} />
  {:else}
    <Empty>You have no current medications on record.</Empty>
  {/if}
  {#if others.length}
    <details class="mt-6">
      <summary class="cursor-pointer rounded-lg py-3 font-semibold text-brand">Past and other medications ({others.length})</summary>
      <MedicationList medications={others} />
    </details>
  {/if}
</Loader>
