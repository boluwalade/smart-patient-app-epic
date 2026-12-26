<script lang="ts">
  import type { Session } from '../auth'
  import { getPatient } from '../fhir'
  import { describePatient } from '../records'
  import Section from './Section.svelte'

  export let session: Session
  export let onExpired: () => void

  const load = async () => describePatient(await getPatient(session))
</script>

<Section what="details" {load} {onExpired} let:data={patient}>
  <h1 class="mb-4 text-4xl">{patient.name}</h1>
  <dl class="flex flex-wrap gap-x-6 gap-y-1">
    <div><dt class="inline text-sm text-gray-600">Gender:</dt> <dd class="inline">{patient.gender}</dd></div>
    <div><dt class="inline text-sm text-gray-600">Date of birth:</dt> <dd class="inline">{patient.birthDate}</dd></div>
    {#if patient.identifier}
      <div class="text-sm text-gray-600">{patient.identifier}</div>
    {/if}
  </dl>
</Section>
