<script lang="ts" generics="T">
  import { onMount } from 'svelte'
  import { isExpired } from '../fhir'

  // Loads one part of the record. If it fails, only this section shows an error.
  export let title = ''
  export let what: string
  export let load: () => Promise<T>
  export let onExpired: () => void

  let state: 'loading' | 'ready' | 'failed' = 'loading'
  let data: T

  const run = async () => {
    state = 'loading'
    try {
      data = await load()
      state = 'ready'
    } catch (error) {
      if (isExpired(error)) onExpired()
      else state = 'failed'
    }
  }
  onMount(run)
</script>

<section class="py-4">
  {#if title}
    <h2 class="mb-4 text-2xl font-bold">{title}</h2>
  {/if}
  {#if state === 'loading'}
    <p class="text-gray-600">Loading {what}...</p>
  {:else if state === 'failed'}
    <p role="alert" class="text-red-700">
      Your {what} could not be loaded.
      <button on:click={run} class="underline">Try again</button>
    </p>
  {:else}
    <slot {data} />
  {/if}
</section>
