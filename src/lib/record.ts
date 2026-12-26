import { writable, type Readable } from 'svelte/store'
import type { MedicationRequest, Observation } from 'fhir/r4'
import type { Session } from './auth'
import { getPatient, isExpired, search } from './fhir'
import { describePatient, labRows, medicationRows, vitals } from './records'

export interface Part<T> extends Readable<{ state: 'loading' | 'failed' } | { state: 'ready'; data: T }> {
  reload: () => Promise<void>
}

// Loads each part of the record once and on its own, so that pages open
// at once and a problem with one part doesn't affect the others.
export const openRecord = (session: Session, onExpired: () => void) => {
  const part = <T>(load: () => Promise<T>): Part<T> => {
    const { subscribe, set } = writable<{ state: 'loading' | 'failed' } | { state: 'ready'; data: T }>({ state: 'loading' })
    const reload = async () => {
      set({ state: 'loading' })
      try {
        set({ state: 'ready', data: await load() })
      } catch (error) {
        if (isExpired(error)) onExpired()
        else set({ state: 'failed' })
      }
    }
    void reload()
    return { subscribe, reload }
  }
  return {
    patient: part(async () => describePatient(await getPatient(session))),
    medications: part(async () => medicationRows(await search<MedicationRequest>(session, 'MedicationRequest'))),
    labs: part(async () => labRows(await search<Observation>(session, 'Observation', { category: 'laboratory' }))),
    vitals: part(async () => vitals(await search<Observation>(session, 'Observation', { category: 'vital-signs' }))),
  }
}
export type PatientRecord = ReturnType<typeof openRecord>
