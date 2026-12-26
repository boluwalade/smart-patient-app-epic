<script lang="ts" generics="T">
  import type { Part } from '../record'

  export let part: Part<T>
  export let what: string
  export let rows = 3
</script>

{#if $part.state === 'loading'}
  <div role="status" class="animate-pulse space-y-3">
    <span class="sr-only">Loading your {what}</span>
    {#each { length: rows } as _}
      <div class="h-16 rounded-2xl bg-line/60"></div>
    {/each}
  </div>
{:else if $part.state === 'failed'}
  <div role="alert" class="card flex flex-wrap items-center justify-between gap-3 p-5">
    <p>Your {what} could not be loaded.</p>
    <button on:click={part.reload} class="btn-quiet">Try again</button>
  </div>
{:else if $part.state === 'ready'}
  <slot data={$part.data} />
{/if}
