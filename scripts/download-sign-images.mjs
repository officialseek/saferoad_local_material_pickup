import { mkdirSync, writeFileSync, existsSync, readdirSync, unlinkSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const SIGNS_DIR = join(ROOT, 'src', 'assets', 'signs')
const VAGMARKEN_PATH = join(ROOT, 'src', 'data', 'vagmarken.ts')
const API = 'https://saferoad-vagservice.se/wp-json/wc/store/products'
const VAGMARKEN_CATEGORY_ID = 17
const FORCE = process.argv.includes('--force')

function getCatalogIds() {
  const content = readFileSync(VAGMARKEN_PATH, 'utf8')
  return new Set([...content.matchAll(/id: '([^']+)'/g)].map((match) => match[1]))
}

function decodeHtml(value) {
  return value
    .replace(/&#8211;/g, '-')
    .replace(/&ndash;/g, '-')
    .replace(/&#215;/g, 'x')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Parse A20, A1-2, C31-50 from a Saferoad product name. */
function parseProductCode(name) {
  const decoded = decodeHtml(name)
  const match = decoded.match(/^([A-Za-z]\d+(?:-\d+)?)/)
  if (!match) return null
  return match[1].toLowerCase()
}

function catalogIdForCode(code, catalogIds) {
  if (catalogIds.has(code)) return code
  const base = code.replace(/-\d+$/, '')
  if (base !== code && catalogIds.has(base)) return base
  return null
}

function codeFromImageUrl(imageUrl) {
  const file = decodeURIComponent(imageUrl.split('/').pop() ?? '')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
  const match = file.match(/^([a-z]\d+)/)
  return match?.[1] ?? null
}

function scoreProduct(code, catalogId, imageUrl) {
  let score = 0
  if (code === catalogId) score += 100
  if (code.endsWith('-1')) score += 30
  if (codeFromImageUrl(imageUrl) === catalogId) score += 80

  const speed = code.match(/-(\d+)$/)
  if (speed) {
    const rank = { 50: 25, 70: 20, 30: 18, 60: 15, 80: 12, 40: 10, 90: 8, 100: 6, 110: 4, 120: 2 }
    score += rank[Number(speed[1])] ?? 0
  }

  return score
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fetchJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
  return { data: await response.json(), headers: response.headers }
}

async function fetchCategoryProducts(categoryId) {
  const products = []
  let page = 1
  while (true) {
    const url = `${API}?category=${categoryId}&per_page=100&page=${page}`
    const { data } = await fetchJson(url)
    if (!Array.isArray(data) || data.length === 0) break
    products.push(...data)
    if (data.length < 100) break
    page++
  }
  return products
}

function extensionFromUrl(url) {
  const path = url.split('?')[0]
  const ext = path.split('.').pop()?.toLowerCase()
  if (ext && ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) return ext
  return 'png'
}

function removeOtherFilesForId(id, keepName) {
  if (!existsSync(SIGNS_DIR)) return
  for (const file of readdirSync(SIGNS_DIR)) {
    const fileId = file.replace(/\.[^.]+$/, '')
    if (fileId === id && file !== keepName) {
      unlinkSync(join(SIGNS_DIR, file))
    }
  }
}

async function downloadImage(url, destPath) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status} for image ${url}`)
  const buffer = Buffer.from(await response.arrayBuffer())
  writeFileSync(destPath, buffer)
}

function pickBestByCatalogId(products, catalogIds) {
  /** @type {Map<string, { product: object, code: string, score: number, imageUrl: string }>} */
  const chosen = new Map()
  const unmatched = []

  for (const product of products) {
    const code = parseProductCode(product.name)
    const imageUrl = product.images?.[0]?.src
    if (!code || !imageUrl) {
      unmatched.push({ name: product.name, reason: !code ? 'saknar vägmärkeskod' : 'saknar bild' })
      continue
    }

    const catalogId = catalogIdForCode(code, catalogIds)
    if (!catalogId) {
      unmatched.push({ name: product.name, reason: `koden ${code} finns inte i katalogen` })
      continue
    }

    const score = scoreProduct(code, catalogId, imageUrl)
    const current = chosen.get(catalogId)
    if (!current || score > current.score) {
      chosen.set(catalogId, { product, code, score, imageUrl })
    }
  }

  const urlOwners = new Map()
  const skippedDuplicates = []
  for (const [catalogId, entry] of [...chosen]) {
    const existingId = urlOwners.get(entry.imageUrl)
    if (!existingId) {
      urlOwners.set(entry.imageUrl, catalogId)
      continue
    }

    const existing = chosen.get(existingId)
    const dropId = entry.score > (existing?.score ?? 0) ? existingId : catalogId
    const keepId = dropId === catalogId ? existingId : catalogId
    skippedDuplicates.push({
      name: chosen.get(dropId).product.name,
      reason: `samma bild som ${keepId}`,
    })
    chosen.delete(dropId)
    urlOwners.set(entry.imageUrl, keepId)
  }

  return { chosen, unmatched: [...unmatched, ...skippedDuplicates] }
}

async function main() {
  mkdirSync(SIGNS_DIR, { recursive: true })
  const catalogIds = getCatalogIds()

  console.log('Hämtar vägmärken från Saferoad Vägservice...')
  const products = await fetchCategoryProducts(VAGMARKEN_CATEGORY_ID)
  console.log(`  ${products.length} produkter i kategorin Vägmärken`)

  const { chosen, unmatched } = pickBestByCatalogId(products, catalogIds)
  console.log(`  ${chosen.size} unika vägmärken matchade mot katalogen\n`)

  const failed = [...unmatched]
  let downloadedCount = 0
  let skipped = 0

  for (const [id, entry] of chosen) {
    const extension = extensionFromUrl(entry.imageUrl)
    const fileName = `${id}.${extension}`
    const destPath = join(SIGNS_DIR, fileName)

    if (!FORCE && existsSync(destPath)) {
      skipped++
      continue
    }

    try {
      await downloadImage(entry.imageUrl, destPath)
      removeOtherFilesForId(id, fileName)
      downloadedCount++
      process.stdout.write(`\r  ${downloadedCount + skipped}/${chosen.size} – ${entry.product.name.slice(0, 40)}`)
      await sleep(80)
    } catch (error) {
      failed.push({ name: entry.product.name, reason: error.message })
    }
  }

  console.log(
    `\n\nKlart: ${downloadedCount} nedladdade, ${skipped} redan fanns, ${failed.length} hoppades över`,
  )
  console.log('Bilder sparas i src/assets/signs/ och importeras automatiskt via signImages.ts')
  console.log('Källa: https://saferoad-vagservice.se/produkt-kategori/skyltar-och-lyktor/vagmarken/')

  if (failed.length > 0) {
    const failLog = join(ROOT, 'scripts', 'sign-image-failures.json')
    writeFileSync(failLog, JSON.stringify(failed, null, 2), 'utf8')
    console.log(`Hoppade över / misslyckade loggade i ${failLog}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
