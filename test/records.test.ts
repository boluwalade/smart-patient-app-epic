import type { MedicationRequest, Observation, Patient } from 'fhir/r4'
import { expect, test } from 'vitest'
import { buildAuthorizeUrl } from '../src/lib/auth'
import { ageFrom, describePatient, formatDate, groupLabs, labRows, medicationRows, readingText, vitals } from '../src/lib/records'

const observation = (fields: Partial<Observation>): Observation =>
  ({ resourceType: 'Observation', status: 'final', code: {}, ...fields })

test('login request uses the parameter names Epic documents', () => {
  const params = new URL(buildAuthorizeUrl('challenge', 'state', 'http://127.0.0.1:5173')).searchParams
  expect([...params.keys()].sort()).toEqual([
    'aud', 'client_id', 'code_challenge', 'code_challenge_method', 'redirect_uri', 'response_type', 'scope', 'state',
  ])
  expect(params.get('response_type')).toBe('code')
})

test('identifier is labelled with its own type', () => {
  const patient: Patient = { resourceType: 'Patient', identifier: [{ type: { text: 'CEID' }, value: '123' }] }
  expect(describePatient(patient).identifier).toBe('CEID: 123')
})

test('empty resources never throw', () => {
  expect(describePatient({ resourceType: 'Patient' } as Patient).name).toBe('Name not available')
  expect(medicationRows([{ resourceType: 'MedicationRequest' } as MedicationRequest])[0].name).toBe('Unnamed medication')
  expect(labRows([observation({})])[0]).toMatchObject({ name: 'Unnamed test', result: 'No result given' })
  expect(vitals([observation({}), observation({ effectiveDateTime: '2024-01-01', component: [{ code: {} }] })]).flatMap((vital) => vital.readings))
    .toEqual([])
})

test('labs show numbers, text, zero and ranges, newest first', () => {
  const rows = labRows([
    observation({ code: { text: 'Old:' }, effectiveDateTime: '2020-01-01', valueString: 'Positive' }),
    observation({
      code: { text: 'New' }, effectiveDateTime: '2024-01-01',
      valueQuantity: { value: 0, unit: 'mg' }, referenceRange: [{ low: { value: 0 }, high: { value: 5 } }],
    }),
  ])
  expect(rows).toEqual([
    { name: 'New', result: '0 mg', range: '0 to 5', status: 'in-range', date: '2024-01-01' },
    { name: 'Old', result: 'Positive', range: '', status: null, date: '2020-01-01' },
  ])
})

test('lab status is given only when it is certain', () => {
  const status = (fields: Partial<Observation>) => labRows([observation(fields)])[0].status
  const range = [{ low: { value: 4, unit: 'g' }, high: { value: 6, unit: 'g' } }]
  expect(status({ valueQuantity: { value: 7, unit: 'g' }, referenceRange: range })).toBe('high')
  expect(status({ valueQuantity: { value: 3, unit: 'g' }, referenceRange: range })).toBe('low')
  expect(status({ valueQuantity: { value: 5, unit: 'mg' }, referenceRange: range })).toBe(null)
  expect(status({ valueQuantity: { value: 5, unit: 'g', comparator: '<' }, referenceRange: range })).toBe(null)
  expect(status({ valueQuantity: { value: 5, unit: 'g' } })).toBe(null)
  // The laboratory's flag wins over our own comparison
  expect(status({ valueQuantity: { value: 5, unit: 'g' }, referenceRange: range, interpretation: [{ coding: [{ code: 'H' }] }] })).toBe('high')
  expect(status({ valueQuantity: { value: 5, unit: 'g' }, referenceRange: range, interpretation: [{ coding: [{ code: 'IND' }] }] })).toBe(null)
})

test('labs are grouped by test', () => {
  const lab = (date: string) => observation({ code: { text: 'A1C' }, effectiveDateTime: date, valueQuantity: { value: 5 } })
  const [group] = groupLabs(labRows([lab('2020-01-01'), lab('2024-01-01')]))
  expect([group.latest.date, group.earlier.length]).toEqual(['2024-01-01', 1])
})

test('withdrawn entries are never shown', () => {
  expect(labRows([observation({ status: 'entered-in-error' })])).toEqual([])
})

const vital = (id: string, observations: Observation[]) => vitals(observations).find((vital) => vital.id === id)!

test('vitals are newest first and in one unit', () => {
  const temperature = (date: string, value: number, code: string) => observation({
    code: { coding: [{ code: '8310-5' }] }, effectiveDateTime: date, valueQuantity: { value, code },
  })
  expect(vital('temperature', [temperature('2024-01-01', 36.5, 'Cel'), temperature('2024-02-01', 98.6, '[degF]'), temperature('2024-03-01', 310, 'K')]).readings)
    .toEqual([{ date: '2024-02-01', values: [37] }, { date: '2024-01-01', values: [36.5] }])
})

test('blood pressure is found in any code order, and never half shown', () => {
  const part = (code: string, value: number) => ({
    code: { coding: [{ code: 'local' }, { code }] }, valueQuantity: { value, unit: 'mmHg' },
  })
  const { readings } = vital('blood-pressure', [
    observation({ effectiveDateTime: '2024-01-01', component: [part('8462-4', 80), part('8480-6', 120)] }),
    observation({ effectiveDateTime: '2024-01-02', component: [part('8480-6', 120)] }),
  ])
  expect(readings.map(readingText)).toEqual(['120/80'])
})

test('age counts only birthdays that have passed', () => {
  expect(ageFrom('1987-09-12', new Date(2026, 8, 11))).toBe(38)
  expect(ageFrom('1987-09-12', new Date(2026, 8, 12))).toBe(39)
  expect(ageFrom('1987')).toBe(undefined)
})

test('dates keep their day and partial dates are left alone', () => {
  expect(formatDate('1987-09-12')).toContain('12')
  expect(formatDate('1987-09')).toBe('1987-09')
  expect(formatDate()).toBe('')
})
