import { createContext, useContext, useLayoutEffect, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { brands, isBrandAvailable, saferoadEnabled, type Brand } from './brands'

const BrandContext = createContext<Brand | null>(null)

const defaultTitle = 'Materialsammanfattning'

function documentTitle(brand: Brand): string {
  const product = brand.id === 'saferoad' ? 'Materialavhämtning' : 'Materialsammanfattning'
  return `${product} – ${brand.name}`
}
const defaultThemeColor = '#212427'

interface BrandProviderProps {
  brandId: string | undefined
  children: ReactNode
}

export function BrandProvider({ brandId, children }: BrandProviderProps) {
  const brand = isBrandAvailable(brandId) ? brands[brandId] : null

  useLayoutEffect(() => {
    if (!brand) return

    const favicon =
      document.querySelector<HTMLLinkElement>("link[rel='icon']") ?? document.createElement('link')
    const themeMeta = document.querySelector<HTMLMetaElement>("meta[name='theme-color']")
    const previousFavicon = favicon.href
    const previousType = favicon.type

    document.documentElement.dataset.brand = brand.id
    document.title = documentTitle(brand)
    favicon.rel = 'icon'
    favicon.type = brand.favicon.endsWith('.svg') ? 'image/svg+xml' : 'image/x-icon'
    favicon.href = brand.favicon
    document.head.appendChild(favicon)
    themeMeta?.setAttribute('content', brand.themeColor)

    return () => {
      delete document.documentElement.dataset.brand
      document.title = defaultTitle
      favicon.type = previousType
      favicon.href = previousFavicon
      themeMeta?.setAttribute('content', defaultThemeColor)
    }
  }, [brand])

  if (!brand) return <Navigate to={saferoadEnabled ? '/' : '/seeklabs'} replace />

  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>
}

export function useBrand(): Brand {
  const brand = useContext(BrandContext)
  if (!brand) {
    throw new Error('useBrand måste användas inuti ett valt varumärke.')
  }
  return brand
}
