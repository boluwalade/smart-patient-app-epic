<script lang="ts">
  import type { Observation } from 'fhir/r4'
  import type { Session } from '../auth'
  import { search } from '../fhir'
  import { vitalSeries } from '../records'
  import LineChart from './LineChart.svelte'
  import Section from './Section.svelte'

  export let session: Session
  export let onExpired: () => void

  const load = async () => vitalSeries(await search<Observation>(session, 'Observation', { category: 'vital-signs' }))
</script>

<Section title="Vitals" what="vitals" {load} {onExpired} let:data={vitals}>
  <div class="grid gap-4 md:grid-cols-2">
    <LineChart
      title="Blood pressure"
      unit="mmHg"
      lines={[
        { label: 'Systolic', color: 'rgb(255, 99, 132)', points: vitals.systolic },
        { label: 'Diastolic', color: '#2b7bba', points: vitals.diastolic },
      ]}
    />
    <LineChart title="Temperature" unit="°C" lines={[{ label: 'Temperature', color: 'rgb(54, 162, 235)', points: vitals.temperature }]} />
    <LineChart title="Weight" unit="kg" lines={[{ label: 'Weight', color: 'rgb(75, 192, 192)', points: vitals.weight }]} />
  </div>
</Section>
