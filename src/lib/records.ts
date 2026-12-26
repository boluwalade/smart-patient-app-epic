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

export const describePatient = (patient: Patient) => {
  const name = patient.name?.find((name) => name.use === 'official') ?? patient.name?.[0]
  const identifier = patient.identifier?.find((identifier) => identifier.value)
  return {
    name: name?.text ?? ([...(name?.given ?? []), name?.family].filter(Boolean).join(' ') || 'Name not available'),
    gender: patient.gender ?? 'Not available',
    birthDate: patient.birthDate ? formatDate(patient.birthDate) : 'Not available',
    identifier: identifier && `${identifier.type?.text ?? 'Patient ID'}: ${identifier.value}`,
  }
}

const newestFirst = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date)

export const medicationRows = (requests: MedicationRequest[]) =>
  requests.map((request) => ({
    name: request.medicationReference?.display ?? conceptText(request.medicationCodeableConcept) ?? 'Unnamed medication',
    status: request.status ?? '',
    date: request.dispenseRequest?.validityPeriod?.start ?? request.authoredOn ?? '',
  })).sort(newestFirst)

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

export const labRows = (observations: Observation[]) =>
  observations.map((observation) => ({
    name: conceptText(observation.code) ?? observation.basedOn?.[0]?.display ?? 'Unnamed test',
    result: resultText(observation),
    range: rangeText(observation),
    date: observationDate(observation),
  })).sort(newestFirst)

export interface Point {
  x: string
  y: number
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

export const vitalSeries = (observations: Observation[]) => {
  const series = { systolic: [] as Point[], diastolic: [] as Point[], temperature: [] as Point[], weight: [] as Point[] }
  const add = (points: Point[], x: string, y: number | undefined) => {
    if (y !== undefined) points.push({ x, y })
  }

  for (const observation of observations) {
    const date = observationDate(observation)
    if (!date) continue
    const component = (code: string) => observation.component?.find((part) => hasCode(part.code, code))?.valueQuantity
    add(series.systolic, date, convert(component('8480-6'), TO_MMHG))
    add(series.diastolic, date, convert(component('8462-4'), TO_MMHG))
    if (hasCode(observation.code, '8310-5')) add(series.temperature, date, convert(observation.valueQuantity, TO_CELSIUS))
    if (hasCode(observation.code, '29463-7')) add(series.weight, date, convert(observation.valueQuantity, TO_KG))
  }

  for (const points of Object.values(series)) points.sort((a, b) => Date.parse(a.x) - Date.parse(b.x))
  return series
}
