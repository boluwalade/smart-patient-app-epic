// Turns FHIR resources into the rows and points that the page shows.
// Almost every FHIR field is optional, so nothing here assumes that one is present.
import type { CodeableConcept, MedicationRequest, Observation, Patient, Quantity } from 'fhir/r4'

const conceptText = (concept?: CodeableConcept) =>
  concept?.text ?? concept?.coding?.find((coding) => coding.display)?.display

const hasCode = (concept: CodeableConcept | undefined, code: string) =>
  concept?.coding?.some((coding) => coding.code === code) ?? false

const quantityText = (quantity: Quantity) =>
  `${quantity.comparator ?? ''}${quantity.value}${quantity.unit ? ` ${quantity.unit}` : ''}`

// FHIR dates can be just a year or a month. Show those as they are, and a full date without shifting its day.
export const formatDate = (date?: string) => {
  if (!date) return ''
  if (!/^\d{4}-\d{2}-\d{2}/.test(date)) return date
  const parsed = new Date(date.length === 10 ? `${date}T00:00:00` : date)
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString(undefined, { dateStyle: 'medium' })
}

export const formatDateTime = (date: string) => {
  const parsed = new Date(date)
  if (date.length <= 10 || Number.isNaN(parsed.getTime())) return formatDate(date)
  return parsed.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export const ageFrom = (birthDate?: string, today = new Date()) => {
  const [year, month, day] = (birthDate ?? '').split('-').map(Number)
  if (!year || !month || !day) return undefined
  const hadBirthday = today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day)
  return today.getFullYear() - year - (hadBirthday ? 0 : 1)
}

export const describePatient = (patient: Patient) => {
  const name = patient.name?.find((name) => name.use === 'official') ?? patient.name?.[0]
  const identifier = patient.identifier?.find((identifier) => identifier.value)
  return {
    firstName: name?.given?.[0] ?? '',
    age: patient.deceasedDateTime || patient.deceasedBoolean ? undefined : ageFrom(patient.birthDate),
    name: name?.text ?? ([...(name?.given ?? []), name?.family].filter(Boolean).join(' ') || 'Name not available'),
    gender: patient.gender ?? 'Not available',
    birthDate: patient.birthDate ? formatDate(patient.birthDate) : 'Not available',
    identifier: identifier && `${identifier.type?.text ?? 'Patient ID'}: ${identifier.value}`,
  }
}

const newestFirst = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date)

const CURRENT_STATUSES = ['active', 'on-hold']

export const medicationRows = (requests: MedicationRequest[]) =>
  requests.filter((request) => request.status !== 'entered-in-error').map((request) => ({
    name: request.medicationReference?.display ?? conceptText(request.medicationCodeableConcept) ?? 'Unnamed medication',
    status: request.status ?? 'unknown',
    current: CURRENT_STATUSES.includes(request.status),
    instructions: request.dosageInstruction?.[0]?.patientInstruction ?? request.dosageInstruction?.[0]?.text ?? '',
    started: Boolean(request.dispenseRequest?.validityPeriod?.start),
    prescriber: request.requester?.display ?? '',
    date: request.dispenseRequest?.validityPeriod?.start ?? request.authoredOn ?? '',
  })).sort(newestFirst)
export type Medication = ReturnType<typeof medicationRows>[number]
export const currentMedications = (medications: Medication[]) => medications.filter((medication) => medication.current)
export const otherMedications = (medications: Medication[]) => medications.filter((medication) => !medication.current)

export const observationDate = (observation: Observation) =>
  observation.effectiveDateTime ?? observation.effectivePeriod?.start ?? observation.issued ?? ''

const resultText = (observation: Observation) => {
  if (observation.valueQuantity?.value !== undefined) return quantityText(observation.valueQuantity)
  return observation.valueString ?? conceptText(observation.valueCodeableConcept) ??
    conceptText(observation.dataAbsentReason) ?? 'No result given'
}

const rangeText = (observation: Observation) => {
  const range = observation.referenceRange?.[0]
  if (range?.text) return range.text
  const low = range?.low?.value
  const high = range?.high?.value
  if (low !== undefined && high !== undefined) return `${low} to ${high}`
  if (low !== undefined) return `${low} or more`
  if (high !== undefined) return `${high} or less`
  return ''
}

export type LabStatus = 'in-range' | 'high' | 'low' | 'outside' | null

const INTERPRETATIONS: Record<string, LabStatus> = {
  N: 'in-range', H: 'high', HH: 'high', HU: 'high', L: 'low', LL: 'low', LU: 'low', A: 'outside', AA: 'outside',
}

// The laboratory's own flag comes first. Without one, the result is compared with its
// range, but only when that is certain. Otherwise there is no status, rather than a guess.
const labStatus = (observation: Observation): LabStatus => {
  const flags = observation.interpretation?.flatMap((concept) => concept.coding ?? []) ?? []
  for (const { code } of flags) if (code && code in INTERPRETATIONS) return INTERPRETATIONS[code]
  if (flags.length) return null

  const quantity = observation.valueQuantity
  const ranges = observation.referenceRange ?? []
  if (quantity?.value === undefined || quantity.comparator || ranges.length !== 1) return null
  const { low, high } = ranges[0]
  if (low?.value === undefined && high?.value === undefined) return null
  if ([low, high].some((limit) => limit?.unit && quantity.unit && limit.unit !== quantity.unit)) return null
  if (low?.value !== undefined && quantity.value < low.value) return 'low'
  if (high?.value !== undefined && quantity.value > high.value) return 'high'
  return 'in-range'
}

export const labRows = (observations: Observation[]) =>
  observations.filter((observation) => observation.status !== 'entered-in-error').map((observation) => ({
    name: (conceptText(observation.code) ?? observation.basedOn?.[0]?.display ?? 'Unnamed test').replace(/:\s*$/, ''),
    result: resultText(observation),
    range: rangeText(observation),
    status: labStatus(observation),
    date: observationDate(observation),
  })).sort(newestFirst)
export type Lab = ReturnType<typeof labRows>[number]

// One group per test, with the newest result first
export const groupLabs = (labs: Lab[]) => {
  const groups = new Map<string, Lab[]>()
  for (const lab of labs) groups.set(lab.name, [...(groups.get(lab.name) ?? []), lab])
  return [...groups].map(([name, results]) => ({ name, latest: results[0], earlier: results.slice(1) }))
}

// Readings can arrive in different units, and one chart needs one unit.
// A reading in a unit we don't know is left out instead of being drawn wrongly.
const convert = (quantity: Quantity | undefined, converters: Record<string, (value: number) => number>) => {
  if (quantity?.value === undefined) return undefined
  const converter = converters[quantity.code ?? ''] ?? converters[quantity.unit ?? '']
  return converter && Math.round(converter(quantity.value) * 100) / 100
}
const same = (value: number) => value
const fromFahrenheit = (value: number) => ((value - 32) * 5) / 9
const TO_CELSIUS = { Cel: same, '°C': same, degC: same, C: same, '[degF]': fromFahrenheit, '°F': fromFahrenheit, degF: fromFahrenheit, F: fromFahrenheit }
const TO_KG = {
  kg: same,
  g: (value: number) => value / 1000,
  '[lb_av]': (value: number) => value * 0.45359237,
  lb: (value: number) => value * 0.45359237,
  '[oz_av]': (value: number) => value * 0.028349523125,
  oz: (value: number) => value * 0.028349523125,
}
const TO_MMHG = { 'mm[Hg]': same, mmHg: same, 'mm Hg': same }
const TO_PER_MINUTE = { '/min': same, 'beats/min': same, '{beats}/min': same, bpm: same }
const TO_PERCENT = { '%': same }

const VITALS = [
  { id: 'blood-pressure', title: 'Blood pressure', unit: 'mmHg', parts: [
    { label: 'Systolic', codes: ['8480-6'], units: TO_MMHG },
    { label: 'Diastolic', codes: ['8462-4'], units: TO_MMHG },
  ] },
  { id: 'pulse', title: 'Heart rate', unit: 'beats/min', parts: [{ label: 'Heart rate', codes: ['8867-4'], units: TO_PER_MINUTE }] },
  { id: 'temperature', title: 'Temperature', unit: '°C', parts: [{ label: 'Temperature', codes: ['8310-5'], units: TO_CELSIUS }] },
  { id: 'weight', title: 'Weight', unit: 'kg', parts: [{ label: 'Weight', codes: ['29463-7'], units: TO_KG }] },
  { id: 'oxygen', title: 'Oxygen level', unit: '%', parts: [{ label: 'Oxygen level', codes: ['59408-5', '2708-6'], units: TO_PERCENT }] },
]

export interface Reading {
  date: string
  values: number[]
}
export interface Vital {
  id: string
  title: string
  unit: string
  labels: string[]
  readings: Reading[]
}

// A reading counts only if it has every part, so blood pressure is never half shown
export const vitals = (observations: Observation[]): Vital[] =>
  VITALS.map(({ id, title, unit, parts }) => {
    const readings: Reading[] = []
    for (const observation of observations) {
      const date = observationDate(observation)
      if (!date || observation.status === 'entered-in-error') continue
      const values = parts.map(({ codes, units }) => {
        const matches = (concept?: CodeableConcept) => codes.some((code) => hasCode(concept, code))
        const quantity = parts.length > 1
          ? observation.component?.find((part) => matches(part.code))?.valueQuantity
          : matches(observation.code) ? observation.valueQuantity : undefined
        return convert(quantity, units)
      })
      if (values.every((value): value is number => value !== undefined)) readings.push({ date, values })
    }
    readings.sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    return { id, title, unit, labels: parts.map((part) => part.label), readings }
  })

export const recordedVitals = (vitals: Vital[]) => vitals.filter((vital) => vital.readings.length)
export const readingText = (reading: Reading) => reading.values.join('/')
