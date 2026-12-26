<script lang="ts">
  import { onMount } from 'svelte'
  import Chart from 'chart.js/auto'
  import 'chartjs-adapter-date-fns'
  import type { Point } from '../records'

  export let title: string
  export let unit: string
  export let lines: { label: string; color: string; points: Point[] }[]

  let canvas: HTMLCanvasElement
  $: hasData = lines.some((line) => line.points.length)

  onMount(() => {
    if (!canvas) return
    const chart = new Chart<'line', Point[]>(canvas, {
      type: 'line',
      data: {
        datasets: lines.map(({ label, color, points }) => ({ label, data: points, borderColor: color, tension: 0.1 })),
      },
      options: {
        maintainAspectRatio: false,
        scales: {
          x: { type: 'time', time: { tooltipFormat: 'PP', minUnit: 'day' } },
          y: { title: { display: true, text: unit } },
        },
      },
    })
    return () => chart.destroy()
  })
</script>

<div class="bg-white p-4 shadow-lg">
  <h3 class="mb-4 text-lg font-bold">{title}</h3>
  {#if hasData}
    <div class="relative h-60" role="img" aria-label="{title} over time, in {unit}">
      <canvas bind:this={canvas}></canvas>
    </div>
  {:else}
    <p class="text-gray-600">No readings on record.</p>
  {/if}
</div>
