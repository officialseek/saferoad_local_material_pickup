import { useLayoutEffect } from 'react'
import { Link } from 'react-router-dom'
import { brands, saferoadEnabled, type Brand } from '../brand/brands'

export function BrandSelectPage() {
  useLayoutEffect(() => {
    delete document.documentElement.dataset.brand
    document.title = 'Materialsammanfattning'
  }, [])

  const tiles: Array<{ brand: Brand; tone: 'light' | 'dark' }> = [
    { brand: brands.seeklabs, tone: 'light' },
    ...(saferoadEnabled ? [{ brand: brands.saferoad, tone: 'dark' as const }] : []),
  ]

  return (
    <main
      className={`grid min-h-svh bg-[#121416] ${
        tiles.length > 1 ? 'grid-rows-2 md:grid-cols-2 md:grid-rows-1' : 'grid-rows-1'
      }`}
    >
      {tiles.map((tile, index) => (
        <BrandTile key={tile.brand.id} brand={tile.brand} tone={tile.tone} delay={index * 140} />
      ))}
    </main>
  )
}

function BrandTile({ brand, tone, delay }: { brand: Brand; tone: 'light' | 'dark'; delay: number }) {
  const light = tone === 'light'

  return (
    <Link
      to={`/${brand.id}`}
      className={`group relative flex flex-col items-center justify-center overflow-hidden px-8 py-12 transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-[-6px] active:scale-[0.995] ${
        light
          ? 'bg-[#f2ece1] text-[#2c3e50] focus-visible:outline-[#7ed957]'
          : 'bg-[#212427] text-[#fefef4] focus-visible:outline-[#e0ff00]'
      }`}
    >
      <span
        aria-hidden
        className={`logo-drift pointer-events-none absolute h-72 w-72 ${
          light ? '-left-16 top-0' : '-right-10 bottom-8'
        }`}
        style={{ animationDelay: `${delay}ms` }}
      >
        <span
          className={`block h-full w-full rounded-full blur-2xl ${
            light ? 'bg-[#7ed957]/60' : 'bg-[#e0ff00]/40'
          }`}
        />
      </span>

      <h1
        className={`logo-copy relative text-[11px] font-semibold uppercase tracking-[0.28em] ${
          light ? 'text-[#2c3e50]/55' : 'text-[#cfd4e5]/80'
        }`}
        style={{ animationDelay: `${180 + delay}ms` }}
      >
        Materialsammanfattning
      </h1>

      <span
        className={`logo-rise relative mt-8 ${light ? '' : 'rounded-2xl bg-black px-5 py-4 shadow-[0_18px_50px_rgba(0,0,0,0.35)]'}`}
        style={{ animationDelay: `${80 + delay}ms`, color: light ? '#7ed957' : '#e0ff00' }}
      >
        <span
          aria-hidden
          className="logo-pulse pointer-events-none absolute left-1/2 top-1/2 h-40 w-40"
          style={{ animationDelay: `${delay}ms` }}
        >
          <span
            className="block h-full w-full rounded-full blur-2xl"
            style={{ backgroundColor: light ? '#7ed957' : '#e0ff00' }}
          />
        </span>
        <span className="logo-float relative block">
          <img
            src={brand.logoGate}
            alt={brand.name}
            className={`w-auto object-contain transition duration-300 group-hover:scale-[1.04] ${
              light ? 'h-36 max-w-[16rem] sm:h-44' : 'h-14 max-w-[18rem] sm:h-16'
            }`}
          />
        </span>
      </span>

      <span
        className={`logo-copy relative mt-8 text-sm font-semibold tracking-wide ${
          light ? 'text-[#2c3e50]' : 'text-[#e0ff00]'
        }`}
        style={{ animationDelay: `${420 + delay}ms` }}
      >
        Fortsätt
        <span aria-hidden className="ml-1 inline-block transition duration-300 group-hover:translate-x-1">
          →
        </span>
      </span>
    </Link>
  )
}
