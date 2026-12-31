export interface MaterialPackage {
  id: string
  code: string
  name: string
  contents: Record<string, number>
}

/** Färdiga paket. Bildfilen heter samma sak som id. */
export const materialPackages: MaterialPackage[] = [
  {
    id: 'x2-kort',
    code: 'X2-kort',
    name: 'X2 kort med stolpe och fot',
    contents: {
      '1m_alu': 1,
      'uni-fot': 1,
    },
  },
  {
    id: 'x2-long',
    code: 'X2-lång',
    name: 'X2 lång med två stolpar och fötter',
    contents: {
      '1m_alu': 2,
      'uni-fot': 2,
    },
  },
  {
    id: 'c2-rödlykta',
    code: 'C2-rödlykta',
    name: 'C2 med rödlykta, 2 m stolpe och två Uni-fötter',
    contents: {
      '2m_alu': 1,
      rödlykta: 1,
      'uni-fot': 2,
    },
  },
]

const packagesById = new Map(materialPackages.map((item) => [item.id, item]))

export function isMaterialPackage(id: string): boolean {
  return packagesById.has(id)
}

export function getPackageContents(id: string): Record<string, number> | undefined {
  return packagesById.get(id)?.contents
}
