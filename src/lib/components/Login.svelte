<script lang="ts">
  import Icon, { type IconName } from './Icon.svelte'

  export let message = ''
  export let onLogin: () => Promise<void>

  let opening = false
  const login = async () => {
    opening = true
    await onLogin()
    opening = false
  }

  const contents: { icon: IconName; text: string }[] = [
    { icon: 'pill', text: 'Medications you take now and took before' },
    { icon: 'flask', text: 'Lab results, with their normal ranges' },
    { icon: 'pulse', text: 'Vitals such as blood pressure, over time' },
  ]
</script>

<main class="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
  <img src="/heart.svg" alt="" class="mb-6 h-12 w-12" />
  <h1 class="text-3xl font-bold tracking-tight">See your health record in one place</h1>
  <p class="mt-3 text-lg text-muted">Log in with the MyChart account you already have.</p>

  {#if message}
    <p role="alert" class="mt-6 flex gap-2 rounded-xl bg-amber-100 p-4 text-amber-950"><Icon name="alert" />{message}</p>
  {/if}

  <button on:click={login} disabled={opening} class="btn-primary mt-6 min-h-14 w-full text-lg disabled:opacity-70">
    {opening ? 'Opening MyChart...' : 'Log in with MyChart'}
  </button>

  <ul class="mt-8 space-y-3">
    {#each contents as { icon, text }}
      <li class="flex items-center gap-3"><span class="text-brand"><Icon name={icon} /></span>{text}</li>
    {/each}
  </ul>

  <p class="mt-8 flex gap-2 border-t border-line pt-5 text-sm text-muted">
    <Icon name="lock" size={18} />
    <span>You choose what to share. This app can't see your password, and it forgets your record when you close the tab.</span>
  </p>
  <p class="mt-3 text-sm text-muted">
    This is a demo on Epic's sandbox. Use one of
    <a href="https://fhir.epic.com/Documentation?docId=testpatients" target="_blank" rel="noreferrer" class="font-medium text-brand underline">Epic's test patients</a>,
    not a real account.
  </p>
</main>
