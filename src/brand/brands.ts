import saferoadFavicon from '../assets/favicon.ico'
import seeklabsIcon from '../assets/logos/svg/ikon-skiffer.svg'
import seeklabsColor from '../assets/logos/svg/seeklabs-farg.svg'
import seeklabsOnDark from '../assets/logos/svg/seeklabs-negativ.svg'
import saferoadLogo from '../assets/saferoad-logo.png'

/**
 * Saferoad-vyn är avstängd tills den ska visas igen.
 * Sätt till true för att ta fram varumärkesvalet och avhämtningsflödet.
 */
export const saferoadEnabled = false

export type BrandId = 'seeklabs' | 'saferoad'

export interface Brand {
  id: BrandId
  name: string
  tagline: string
  website?: string
  themeColor: string
  favicon: string
  logoHeader: string
  logoFooter: string
  logoGate: string
  headerLogoClassName: string
  footerLogoClassName: string
}

export const brands: Record<BrandId, Brand> = {
  seeklabs: {
    id: 'seeklabs',
    name: 'Seeklabs',
    tagline: 'Materialkatalog',
    themeColor: '#2C3E50',
    favicon: seeklabsIcon,
    logoHeader: seeklabsOnDark,
    logoFooter: seeklabsColor,
    logoGate: seeklabsColor,
    headerLogoClassName: 'h-14 w-auto max-w-[9.5rem] object-contain object-left',
    footerLogoClassName: 'mx-auto h-14 w-auto max-w-[8.5rem] object-contain',
  },
  saferoad: {
    id: 'saferoad',
    name: 'Saferoad',
    tagline: 'Trafiksäkerhet',
    website: 'https://www.saferoad-traffic.se/',
    themeColor: '#212427',
    favicon: saferoadFavicon,
    logoHeader: saferoadLogo,
    logoFooter: saferoadLogo,
    logoGate: saferoadLogo,
    headerLogoClassName: 'h-8 w-auto max-w-[160px] object-contain object-left drop-shadow-sm',
    footerLogoClassName: 'mx-auto h-4 w-auto max-w-[160px] object-contain brightness-0',
  },
}

export function isBrandId(value: string | undefined): value is BrandId {
  return value === 'seeklabs' || value === 'saferoad'
}

export function isBrandAvailable(value: string | undefined): value is BrandId {
  return isBrandId(value) && (value !== 'saferoad' || saferoadEnabled)
}
