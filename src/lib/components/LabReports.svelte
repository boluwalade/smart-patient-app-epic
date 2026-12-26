<script lang="ts">
  import type { Observation } from 'fhir/r4'
  import type { Session } from '../auth'
  import { search } from '../fhir'
  import { formatDate, labRows } from '../records'
  import Section from './Section.svelte'

  export let session: Session
  export let onExpired: () => void

  const load = async () => labRows(await search<Observation>(session, 'Observation', { category: 'laboratory' }))
</script>

<Section title="Laboratory results" what="laboratory results" {load} {onExpired} let:data={labs}>
  {#if labs.length}
    <div class="overflow-x-auto">
      <table class="w-full text-left">
        <thead>
          <tr class="border-b"><th class="py-2 pr-4">Test</th><th class="py-2 pr-4">Result</th><th class="py-2 pr-4">Reference range</th><th class="py-2">Date</th></tr>
        </thead>
        <tbody>
          {#each labs as lab}
            <tr class="hover:bg-gray-100">
              <td class="py-2 pr-4">{lab.name}</td>
              <td class="py-2 pr-4">{lab.result}</td>
              <td class="py-2 pr-4">{lab.range}</td>
              <td class="py-2">{formatDate(lab.date)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <p class="text-gray-600">No laboratory results on record.</p>
  {/if}
</Section>
