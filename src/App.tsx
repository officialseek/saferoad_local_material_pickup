import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useParams } from 'react-router-dom'
import { saferoadEnabled } from './brand/brands'
import { BrandProvider, useBrand } from './brand/BrandProvider'
import { RequireJobContext } from './components/RequireJobContext'
import { BrandSelectPage } from './pages/BrandSelectPage'
import { EventLogDetailPage } from './pages/EventLogDetailPage'
import { EventLogPage } from './pages/EventLogPage'
import { HomePage } from './pages/HomePage'
import { JobSetupPage } from './pages/JobSetupPage'
import { MaterialSummaryPage } from './pages/MaterialSummaryPage'
import { MaterialTextPage } from './pages/MaterialTextPage'

const PickupPage = lazy(() =>
  import('./pages/PickupPage').then((module) => ({ default: module.PickupPage })),
)

function PageLoader() {
  return (
    <div className="glass-panel-strong flex min-h-40 items-center justify-center p-8">
      <p className="text-sm text-saferoad-charcoal-soft">Laddar…</p>
    </div>
  )
}

function BrandedRoutes() {
  const { brand } = useParams()

  return (
    <BrandProvider brandId={brand}>
      <Outlet />
    </BrandProvider>
  )
}

function LegacyPickupRedirect() {
  const { platsId } = useParams()
  if (!saferoadEnabled) return <Navigate to="/seeklabs" replace />
  return <Navigate to={`/saferoad/plats/${platsId ?? ''}`} replace />
}

function BrandIndex() {
  const brand = useBrand()
  if (brand.id === 'seeklabs') return <JobSetupPage />
  return <HomePage />
}

function SeeklabsOnly({ children }: { children: ReactNode }) {
  const { brand } = useParams()
  if (brand !== 'seeklabs') return <Navigate to={`/${brand ?? 'seeklabs'}`} replace />
  return children
}

function PickupRoute() {
  const { brand } = useParams()
  if (!saferoadEnabled || brand !== 'saferoad') {
    return <Navigate to="/seeklabs" replace />
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <PickupPage />
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<BrandSelectPage />} />
        <Route path="/plats/:platsId" element={<LegacyPickupRedirect />} />
        <Route path="/:brand" element={<BrandedRoutes />}>
          <Route index element={<BrandIndex />} />
          <Route
            path="material"
            element={
              <SeeklabsOnly>
                <RequireJobContext>
                  <MaterialSummaryPage />
                </RequireJobContext>
              </SeeklabsOnly>
            }
          />
          <Route
            path="text"
            element={
              <SeeklabsOnly>
                <RequireJobContext>
                  <MaterialTextPage />
                </RequireJobContext>
              </SeeklabsOnly>
            }
          />
          <Route
            path="logg"
            element={
              <SeeklabsOnly>
                <EventLogPage />
              </SeeklabsOnly>
            }
          />
          <Route
            path="logg/:eventId"
            element={
              <SeeklabsOnly>
                <EventLogDetailPage />
              </SeeklabsOnly>
            }
          />
          <Route path="plats/:platsId" element={<PickupRoute />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
