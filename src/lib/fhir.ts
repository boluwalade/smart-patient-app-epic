import axios from 'axios'
import type { Bundle, FhirResource, Patient } from 'fhir/r4'
import type { Session } from './auth'
import { BASE_URL } from './config'

const get = async <T>(session: Session, url: string, params?: Record<string, string>) => {
  const { data } = await axios.get<T>(url, {
    params,
    headers: { Authorization: `Bearer ${session.accessToken}`, Accept: 'application/fhir+json' },
  })
  return data
}

export const getPatient = (session: Session) =>
  get<Patient>(session, `${BASE_URL}/Patient/${encodeURIComponent(session.patient)}`)

// Gets every page of a search. Epic can mix OperationOutcome messages into
// the results, so only resources of the requested type are returned.
export const search = async <T extends FhirResource>(
  session: Session,
  type: T['resourceType'],
  params: Record<string, string> = {},
): Promise<T[]> => {
  const resources: T[] = []
  let bundle = await get<Bundle>(session, `${BASE_URL}/${type}`, { patient: session.patient, ...params })
  while (true) {
    for (const { resource } of bundle.entry ?? []) {
      if (resource?.resourceType === type) resources.push(resource as T)
    }
    const next = bundle.link?.find((link) => link.relation === 'next')?.url
    if (!next) return resources
    // The access token goes along with this request, so never send it anywhere else
    if (!next.startsWith(`${BASE_URL}/`)) throw new Error('Unexpected address for the next page')
    bundle = await get<Bundle>(session, next)
  }
}

export const isExpired = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 401
