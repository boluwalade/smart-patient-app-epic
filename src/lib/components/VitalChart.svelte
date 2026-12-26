<script lang="ts">
  import { onDestroy } from 'svelte'
  import Chart from 'chart.js/auto'
  import 'chartjs-adapter-date-fns'
  import type { Reading, Vital } from '../records'

  export let vital: Vital
  export let readings: Reading[]

  const COLORS = ['#257de0', '#f47230']
  const MUTED = '#52666b'
  const GRID = '#e6ecec'
  // Don't draw a line across a long time without readings, because nothing is known about it
  const LONGEST_GAP = 60 * 24 * 60 * 60 * 1000

  let canvas: HTMLCanvasElement
  let chart: Chart<'line', { x: number; y: number }[]> | undefined

  const draw = (vital: Vital, readings: Reading[]) => {
    chart?.destroy()
    const oldestFirst = [...readings].reverse()
    chart = new Chart<'line', { x: number; y: number }[]>(canvas, {
      type: 'line',
      data: {
        datasets: vital.labels.map((label, i) => ({
          label,
          data: oldestFirst.map((reading) => ({ x: Date.parse(reading.date), y: reading.values[i] })),
          borderColor: COLORS[i],
          backgroundColor: COLORS[i],
          pointBorderColor: '#fff',
          borderWidth: 2,
          pointRadius: readings.length > 40 ? 0 : 4,
          pointHoverRadius: 6,
          pointHitRadius: 16,
          spanGaps: LONGEST_GAP,
        })),
      },
      options: {
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: vital.labels.length > 1, align: 'start', labels: { color: MUTED, boxHeight: 3, boxWidth: 18 } },
          tooltip: { callbacks: { label: (item) => ` ${item.dataset.label}: ${item.parsed.y} ${vital.unit}` } },
        },
        scales: {
          x: {
            type: 'time',
            time: { tooltipFormat: 'PP p', minUnit: 'day' },
            grid: { display: false },
            border: { color: GRID },
            ticks: { color: MUTED, maxRotation: 0, autoSkipPadding: 24 },
          },
          y: { grid: { color: GRID }, border: { display: false }, ticks: { color: MUTED, maxTicksLimit: 6 }, grace: '10%' },
        },
      },
    })
  }

  $: if (canvas) draw(vital, readings)
  onDestroy(() => chart?.destroy())
</script>

<div class="relative h-72" role="img" aria-label="{vital.title} over time, in {vital.unit}. The table below has the same readings.">
  <canvas bind:this={canvas}></canvas>
</div>
