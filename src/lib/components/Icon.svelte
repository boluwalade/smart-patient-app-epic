<script lang="ts" context="module">
  const PATHS = {
    home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
    pill: 'M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7zM8.5 8.5l7 7',
    flask: 'M9 3h6M10 3v6l-5.5 9A2 2 0 0 0 6.200 21h11.600a2 2 0 0 0 1.700-3L14 9V3M7.500 15h9',
    pulse: 'M3 12h4l3-8 4 16 3-8h4',
    check: 'M5 12.500l4.500 4.500L19 7.500',
    up: 'M12 19V5M6 11l6-6 6 6',
    down: 'M12 5v14M6 13l6 6 6-6',
    alert: 'M12 8v5M12 16.500v.010M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    right: 'M9 6l6 6-6 6',
    lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
    exit: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9',
  }
  export type IconName = keyof typeof PATHS
</script>

<script lang="ts">
  export let name: IconName
  export let size = 20
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="shrink-0">
  <path d={PATHS[name]} />
</svg>
