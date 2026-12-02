import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { saferoadEnabled } from '../brand/brands'
import { useBrand } from '../brand/BrandProvider'

interface LayoutProps {
  children: ReactNode
  subtitle?: string
  wide?: boolean
}

export function Layout({ children, subtitle = 'Materialavhämtning', wide = false }: LayoutProps) {
  const brand = useBrand()

  return (
    <div className="relative flex min-h-svh flex-col">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-16 top-24 h-64 w-64 rounded-full bg-saferoad-yellow/20 blur-3xl" />
        <div className="absolute -right-12 top-1/3 h-72 w-72 rounded-full bg-saferoad-forest/12 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-56 w-56 rounded-full bg-saferoad-steel/25 blur-3xl" />
      </div>

      <header className="glass-header sticky top-0 z-20">
        <div className="mx-auto flex max-w-lg items-center gap-4 px-4 py-3">
          <Link
            to="/"
            aria-label="Till startsidan"
            className="shrink-0 transition hover:opacity-85"
          >
            <img src={brand.logoHeader} alt={brand.name} className={brand.headerLogoClassName} />
          </Link>
          <div className="min-w-0 border-l border-white/15 pl-4">
            <p className="truncate text-sm font-semibold text-saferoad-warm-white">{subtitle}</p>
            <p className="text-xs text-saferoad-steel/90">{brand.tagline}</p>
          </div>
        </div>
      </header>

      <main className={`mx-auto w-full flex-1 px-4 py-6 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>{children}</main>

      <footer className="glass-footer">
        <div className="mx-auto flex max-w-lg flex-col items-center gap-2 px-4 py-4 text-center text-xs text-saferoad-charcoal-soft">
          {brand.website ? (
            <a href={brand.website} target="_blank" rel="noopener noreferrer" className="glass-link">
              <img src={brand.logoFooter} alt={brand.name} className={brand.footerLogoClassName} />
            </a>
          ) : (
            <img src={brand.logoFooter} alt={brand.name} className={brand.footerLogoClassName} />
          )}
          <p>Sebastian Ekström – 2026</p>
          {saferoadEnabled && (
            <Link to="/" className="glass-link">
              Välj annat varumärke
            </Link>
          )}
        </div>
      </footer>
    </div>
  )
}
