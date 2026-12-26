<script lang="ts">
  import { onMount } from 'svelte'
  import { clearSession, finishLogin, loadSession, startLogin, type Session } from './lib/auth'
  import PatientDemographics from './lib/components/PatientDemographics.svelte'
  import MedicationRequest from './lib/components/MedicationRequest.svelte'
  import LabReports from './lib/components/LabReports.svelte'
  import VitalSigns from './lib/components/VitalSigns.svelte'

  let loading = true
  let session: Session | null = null
  let message = ''

  const endSession = (reason = '') => {
    clearSession()
    session = null
    message = reason
  }
  const onExpired = () => endSession('Your session has ended. Please log in again.')

  const logIn = async () => {
    message = ''
    try {
      await startLogin()
    } catch {
      message = 'The login could not be started. Please try again.'
    }
  }

  onMount(async () => {
    try {
      session = (await finishLogin()) ?? loadSession()
    } catch (error) {
      endSession(error instanceof Error ? error.message : 'Something went wrong. Please log in again.')
    }
    loading = false
  })
</script>

<main class="mx-auto max-w-5xl p-4">
  {#if loading}
    <p>Loading...</p>
  {:else if session}
    <div class="flex justify-end">
      <button on:click={() => endSession()} class="rounded border border-gray-400 px-3 py-1 hover:bg-gray-100">
        Log out
      </button>
    </div>
    <PatientDemographics {session} {onExpired} />
    <MedicationRequest {session} {onExpired} />
    <LabReports {session} {onExpired} />
    <VitalSigns {session} {onExpired} />
  {:else}
    <div class="flex h-screen flex-col items-center justify-center gap-4">
      {#if message}
        <p role="alert" class="text-red-700">{message}</p>
      {/if}
      <button on:click={logIn} class="rounded bg-green-700 px-4 py-2 font-bold text-white hover:bg-green-800">
        Login With Epic
      </button>
    </div>
  {/if}
</main>
