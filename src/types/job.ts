export type JobKind = 'retur' | 'avhamtning'
export type DepotId = 'lund' | 'malmo'

export interface JobContext {
  kind: JobKind
  depot: DepotId
}

export interface JobOption<T extends string> {
  id: T
  label: string
  description: string
}

export const jobKinds: Array<JobOption<JobKind>> = [
  {
    id: 'retur',
    label: 'Retur',
    description: 'Material som lämnas tillbaka till depån.',
  },
  {
    id: 'avhamtning',
    label: 'Avhämtning',
    description: 'Material som hämtas ut från depån.',
  },
]

export const depots: Array<JobOption<DepotId>> = [
  {
    id: 'lund',
    label: 'Depå Lund',
    description: 'Registrera mot depån i Lund.',
  },
  {
    id: 'malmo',
    label: 'Depå Malmö',
    description: 'Registrera mot depån i Malmö.',
  },
]

export function isJobKind(value: unknown): value is JobKind {
  return value === 'retur' || value === 'avhamtning'
}

export function isDepotId(value: unknown): value is DepotId {
  return value === 'lund' || value === 'malmo'
}

export function jobKindLabel(kind: JobKind): string {
  return kind === 'retur' ? 'Retur' : 'Avhämtning'
}

export function depotLabel(depot: DepotId): string {
  return depot === 'lund' ? 'Depå Lund' : 'Depå Malmö'
}

export function jobMaterialTitle(kind: JobKind): string {
  return kind === 'retur' ? 'Returnerat material' : 'Avhämtat material'
}

export function jobFilenamePrefix(job: JobContext): string {
  return `seeklabs-${job.kind}-${job.depot}`
}
