import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useBrand } from '../brand/BrandProvider'
import { readJobContext } from '../services/jobContext'

export function RequireJobContext({ children }: { children: ReactNode }) {
  const brand = useBrand()
  if (!readJobContext()) return <Navigate to={`/${brand.id}`} replace />
  return children
}
