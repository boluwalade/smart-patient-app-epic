<script lang="ts">
  import { tick } from 'svelte'
  import type { Session } from '../auth'
  import { openRecord } from '../record'
  import Icon, { type IconName } from './Icon.svelte'
  import Labs from './Labs.svelte'
  import Medications from './Medications.svelte'
  import Overview from './Overview.svelte'
  import Vitals from './Vitals.svelte'

  export let session: Session
  export let onLogout: () => void
  export let onExpired: () => void

  const PAGES: { id: string; label: string; title: string; icon: IconName }[] = [
    { id: 'overview', label: 'Overview', title: 'Overview', icon: 'home' },
    { id: 'medications', label: 'Medications', title: 'Your medications', icon: 'pill' },
    { id: 'labs', label: 'Labs', title: 'Your lab results', icon: 'flask' },
    { id: 'vitals', label: 'Vitals', title: 'Your vitals', icon: 'pulse' },
  ]

  const record = openRecord(session, onExpired)
  const { patient } = record

  // The page is in the address, so the back button works
  let hash = window.location.hash.slice(1)
  let heading: HTMLElement
  $: [pageId, detail = ''] = hash.split('/')
  $: page = PAGES.find((page) => page.id === pageId) ?? PAGES[0]

  const onHashChange = async () => {
    const before = page
    hash = window.location.hash.slice(1)
    await tick()
    if (page === before) return
    window.scrollTo(0, 0)
    heading?.focus({ preventScroll: true })
  }
</script>

<svelte:window on:hashchange={onHashChange} />
<svelte:head><title>{page.label} · My health record</title></svelte:head>

<header class="border-b border-line bg-white">
  <div class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
    <a href="#overview" class="flex items-center gap-3 font-bold"><img src="/heart.svg" alt="" class="h-9 w-9" />My health record</a>
    <button on:click={onLogout} class="btn min-h-11 px-3 text-muted hover:bg-canvas hover:text-ink"><Icon name="exit" size={18} />Log out</button>
  </div>
  <!-- At the bottom of a phone screen, within reach of a thumb. Under the header on larger screens. -->
  <nav aria-label="Main" class="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] sm:static sm:border-0">
    <ul class="mx-auto flex max-w-5xl sm:gap-2 sm:px-4">
      {#each PAGES as item (item.id)}
        <li class="flex-1 sm:flex-none">
          <a
            href="#{item.id}"
            aria-current={item === page ? 'page' : undefined}
            class="flex min-h-14 flex-col items-center justify-center gap-0.5 border-t-2 text-xs font-medium sm:min-h-12 sm:flex-row sm:gap-2 sm:border-b-2 sm:border-t-0 sm:px-3 sm:text-base {item === page
              ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'}"
          ><Icon name={item.icon} />{item.label}</a>
        </li>
      {/each}
    </ul>
  </nav>
</header>

<main class="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:pb-12 sm:pt-8">
  <div class="mb-6">
    <h1 bind:this={heading} tabindex="-1" class="text-3xl font-bold tracking-tight outline-none">
      {#if page.id === 'overview'}
        {$patient.state === 'ready' && $patient.data.firstName ? `Hello, ${$patient.data.firstName}` : 'Hello'}
      {:else}
        {page.title}
      {/if}
    </h1>
    {#if page.id === 'overview'}
      {#if $patient.state === 'ready'}
        <p class="mt-1 text-muted">
          {[$patient.data.name, `Born ${$patient.data.birthDate}${$patient.data.age === undefined ? '' : ` (age ${$patient.data.age})`}`, $patient.data.identifier].filter(Boolean).join(' · ')}
        </p>
      {:else if $patient.state === 'failed'}
        <p role="alert" class="mt-1 text-muted">Your details could not be loaded. <button on:click={patient.reload} class="font-medium text-brand underline">Try again</button></p>
      {/if}
    {/if}
  </div>

  {#if page.id === 'medications'}
    <Medications {record} />
  {:else if page.id === 'labs'}
    <Labs {record} />
  {:else if page.id === 'vitals'}
    <Vitals {record} selected={detail} />
  {:else}
    <Overview {record} />
  {/if}
</main>
