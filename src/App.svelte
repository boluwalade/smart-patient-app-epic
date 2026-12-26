<script lang="ts">
  import { onMount } from 'svelte'
  import { clearSession, finishLogin, loadSession, startLogin, type Session } from './lib/auth'
  import Login from './lib/components/Login.svelte'
  import Record from './lib/components/Record.svelte'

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

{#if loading}
  <p role="status" class="p-8 text-center text-muted">Opening your record...</p>
{:else if session}
  <Record {session} {onExpired} onLogout={() => endSession('You are logged out.')} />
{:else}
  <Login {message} onLogin={logIn} />
{/if}
