import type { MedicationRequest, Observation, Patient } from 'fhir/r4'
import { expect, test } from 'vitest'
import { buildAuthorizeUrl } from '../src/lib/auth'
import { describePatient, formatDate, labRows, medicationRows, vitalSeries } from '../src/lib/records'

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
  expect(vitalSeries([observation({}), observation({ effectiveDateTime: '2024-01-01', component: [{ code: {} }] })]))
    .toEqual({ systolic: [], diastolic: [], temperature: [], weight: [] })
})

test('labs show numbers, text, zero and ranges, newest first', () => {
  const rows = labRows([
    observation({ code: { text: 'Old' }, effectiveDateTime: '2020-01-01', valueString: 'Positive' }),
    observation({
      code: { text: 'New' }, effectiveDateTime: '2024-01-01',
      valueQuantity: { value: 0, unit: 'mg' }, referenceRange: [{ low: { value: 0 }, high: { value: 5 } }],
    }),
  ])
  expect(rows).toEqual([
    { name: 'New', result: '0 mg', range: '0 to 5', date: '2024-01-01' },
    { name: 'Old', result: 'Positive', range: '', date: '2020-01-01' },
  ])
})

test('vitals are put in date order and one unit', () => {
  const temperature = (date: string, value: number, code: string) => observation({
    code: { coding: [{ code: '8310-5' }] }, effectiveDateTime: date, valueQuantity: { value, code },
  })
  expect(vitalSeries([temperature('2024-02-01', 98.6, '[degF]'), temperature('2024-01-01', 36.5, 'Cel'), temperature('2024-03-01', 310, 'K')]).temperature)
    .toEqual([{ x: '2024-01-01', y: 36.5 }, { x: '2024-02-01', y: 37 }])
})

test('blood pressure is found whichever order its codes are in', () => {
  const part = (code: string, value: number) => ({
    code: { coding: [{ code: 'local' }, { code }] }, valueQuantity: { value, unit: 'mmHg' },
  })
  const series = vitalSeries([observation({ effectiveDateTime: '2024-01-01', component: [part('8462-4', 80), part('8480-6', 120)] })])
  expect([series.systolic[0].y, series.diastolic[0].y]).toEqual([120, 80])
})

test('dates keep their day and partial dates are left alone', () => {
  expect(formatDate('1987-09-12')).toContain('12')
  expect(formatDate('1987-09')).toBe('1987-09')
  expect(formatDate()).toBe('')
})
