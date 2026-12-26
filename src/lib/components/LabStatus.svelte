<script lang="ts">
  import type { LabStatus } from '../records'
  import Icon, { type IconName } from './Icon.svelte'

  export let status: LabStatus

  const LOOKS: Record<NonNullable<LabStatus>, { text: string; icon: IconName; style: string }> = {
    'in-range': { text: 'In range', icon: 'check', style: 'bg-emerald-50 text-emerald-900' },
    high: { text: 'Above range', icon: 'up', style: 'bg-amber-100 text-amber-950' },
    low: { text: 'Below range', icon: 'down', style: 'bg-amber-100 text-amber-950' },
    outside: { text: 'Outside range', icon: 'alert', style: 'bg-amber-100 text-amber-950' },
  }
  $: look = status && LOOKS[status]
</script>

{#if look}
  <span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-medium {look.style}">
    <Icon name={look.icon} size={14} />{look.text}
  </span>
{/if}
