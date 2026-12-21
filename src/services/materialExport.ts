import {
  countMaterials,
  formatMaterialSummaryText,
  formatSummaryDateTime,
  type MaterialGroup,
} from '../data/materialSummary'
import { depotLabel, jobKindLabel, type JobContext } from '../types/job'
import { loadPdfLogo, type PdfLogo } from './pdfLogo'

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const LEFT = 48
const RIGHT = 547
const BODY_TOP = 786
const BODY_BOTTOM = 64
const SKIFFER = '0.173 0.243 0.314'
const LIME = '0.494 0.851 0.341'
const MUTED = '0.290 0.384 0.471'

type SummaryBlock =
  | { type: 'title'; title: string; total: number; dateLabel: string }
  | { type: 'job'; kindLabel: string; depotLabel: string }
  | { type: 'category'; label: string }
  | { type: 'material'; code: string; name: string }

function pdfLiteral(value: string): string {
  let encoded = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    const byte = code <= 255 ? code : 63
    if (byte === 40 || byte === 41 || byte === 92) {
      encoded += `\\${String.fromCharCode(byte)}`
    } else if (byte < 32 || byte > 126) {
      encoded += `\\${byte.toString(8).padStart(3, '0')}`
    } else {
      encoded += String.fromCharCode(byte)
    }
  }
  return `(${encoded})`
}

function textCommand(
  font: 'F1' | 'F2',
  size: number,
  color: string,
  x: number,
  y: number,
  value: string,
): string {
  return `${color} rg\nBT\n/${font} ${size} Tf\n1 0 0 1 ${x} ${y} Tm\n${pdfLiteral(value)} Tj\nET\n`
}

const NAME_SIZE = 10
const NAME_X = LEFT + 56
const NAME_MAX_WIDTH = RIGHT - NAME_X

/** Ungefärliga Helvetica-bredder, i tusendelar av teckenstorleken. */
const HELVETICA_WIDTH: Record<string, number> = {
  ' ': 278,
  '.': 278,
  ',': 278,
  '-': 333,
  i: 222,
  j: 222,
  l: 222,
  I: 278,
  f: 278,
  t: 278,
  r: 333,
  c: 500,
  k: 500,
  s: 500,
  v: 500,
  x: 500,
  y: 500,
  z: 500,
  m: 833,
  w: 722,
  M: 833,
  W: 944,
}

function textWidth(value: string, size: number, bold = false): number {
  let units = 0
  for (const char of value) {
    const letter = char.toLowerCase()
    const base = HELVETICA_WIDTH[char] ?? HELVETICA_WIDTH[letter] ?? (letter === char ? 556 : 667)
    units += base
  }
  return (units / 1000) * size * (bold ? 1.08 : 1)
}

function wrapText(value: string, size: number, maxWidth: number, bold = false): string[] {
  const words = value.split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (current && textWidth(next, size, bold) > maxWidth) {
      lines.push(current)
      current = word
    } else {
      current = next
    }
  }

  if (current) lines.push(current)
  return lines.length > 0 ? lines : ['']
}

function materialLines(name: string): string[] {
  return wrapText(name, NAME_SIZE, NAME_MAX_WIDTH)
}

function blockHeight(block: SummaryBlock): number {
  if (block.type === 'job') return 78
  if (block.type === 'title') return 58
  if (block.type === 'category') return 28
  return 15 + (materialLines(block.name).length - 1) * 13
}

function drawBlock(block: SummaryBlock, y: number): string {
  if (block.type === 'job') {
    return [
      `${LIME} rg\n${LEFT} ${y - 70} ${RIGHT - LEFT} 70 re f\n`,
      textCommand('F2', 9, SKIFFER, LEFT + 14, y - 16, 'KATEGORI OCH DEPÅ'),
      textCommand('F2', 20, SKIFFER, LEFT + 14, y - 38, block.kindLabel),
      textCommand('F2', 16, SKIFFER, LEFT + 14, y - 58, block.depotLabel),
    ].join('')
  }

  if (block.type === 'title') {
    return [
      textCommand('F2', 18, SKIFFER, LEFT, y - 18, block.title),
      textCommand('F1', 10, MUTED, LEFT, y - 38, `${block.total} vägmärken  ·  ${block.dateLabel}`),
      `${LIME} RG\n1.4 w\n${LEFT} ${y - 48} m ${RIGHT} ${y - 48} l S\n`,
    ].join('')
  }

  if (block.type === 'category') {
    return textCommand('F2', 12, SKIFFER, LEFT, y - 16, block.label)
  }

  const lines = materialLines(block.name)
  return [
    textCommand('F2', 10, SKIFFER, LEFT, y - 11, block.code),
    ...lines.map((line, index) =>
      textCommand('F1', 10, SKIFFER, NAME_X, y - 11 - index * 13, line),
    ),
  ].join('')
}

function bodyTopFor(logo: PdfLogo | null): number {
  return logo ? 748 : BODY_TOP
}

function pageChrome(
  pageNumber: number,
  pageCount: number,
  title: string,
  logo: PdfLogo | null,
  headerLabel: string,
): string {
  const footer = textCommand(
    'F1',
    8,
    MUTED,
    LEFT,
    36,
    `Seeklabs  ·  ${title}  ·  sida ${pageNumber} av ${pageCount}`,
  )

  if (!logo) {
    return [
      textCommand('F2', 9, SKIFFER, LEFT, 814, 'SEEKLABS'),
      textCommand('F1', 9, MUTED, 360, 814, headerLabel),
      `${LIME} RG\n1 w\n${LEFT} 806 m ${RIGHT} 806 l S\n`,
      footer,
    ].join('')
  }

  const height = 46
  const width = height * (logo.width / logo.height)
  const x = LEFT
  const y = 774
  const labelX = Math.max(280, RIGHT - textWidth(headerLabel, 9))

  return [
    `q\n${width.toFixed(2)} 0 0 ${height.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm\n/Im1 Do\nQ\n`,
    textCommand('F1', 9, MUTED, labelX, y + 16, headerLabel),
    `${LIME} RG\n1 w\n${LEFT} 766 m ${RIGHT} 766 l S\n`,
    footer,
  ].join('')
}

function paginate(blocks: SummaryBlock[], bodyTop: number): SummaryBlock[][] {
  const pages: SummaryBlock[][] = []
  let current: SummaryBlock[] = []
  let y = bodyTop

  const nextPage = () => {
    if (current.length === 0) return
    pages.push(current)
    current = []
    y = bodyTop
  }

  blocks.forEach((block, index) => {
    const following = blocks[index + 1]
    const needed =
      blockHeight(block) + (block.type === 'category' && following ? blockHeight(following) : 0)
    if (current.length > 0 && y - needed < BODY_BOTTOM) nextPage()
    current.push(block)
    y -= blockHeight(block)
  })

  if (current.length > 0) pages.push(current)
  return pages
}

function renderPage(
  blocks: SummaryBlock[],
  pageNumber: number,
  pageCount: number,
  title: string,
  logo: PdfLogo | null,
  headerLabel: string,
): string {
  let y = bodyTopFor(logo)
  let stream = pageChrome(pageNumber, pageCount, title, logo, headerLabel)
  for (const block of blocks) {
    stream += drawBlock(block, y)
    y -= blockHeight(block)
  }
  return stream
}

export function buildMaterialSummaryPdf(
  groups: MaterialGroup[],
  generatedAt = new Date(),
  title = 'Materialsammanfattning',
  logo: PdfLogo | null = null,
  job?: JobContext,
): Uint8Array {
  const blocks: SummaryBlock[] = []

  if (job) {
    blocks.push({
      type: 'job',
      kindLabel: jobKindLabel(job.kind),
      depotLabel: depotLabel(job.depot),
    })
  }

  blocks.push({
    type: 'title',
    title,
    total: countMaterials(groups),
    dateLabel: formatSummaryDateTime(generatedAt),
  })

  for (const group of groups) {
    blocks.push({ type: 'category', label: group.category })
    for (const item of group.items) {
      blocks.push({ type: 'material', code: item.code, name: item.name })
    }
  }

  const bodyTop = bodyTopFor(logo)
  const pages = paginate(blocks, bodyTop)
  const headerLabel = job
    ? `${jobKindLabel(job.kind)}  ·  ${depotLabel(job.depot)}`
    : 'Materialkatalog'
  return assemblePdf(
    pages.map((page, index) =>
      renderPage(page, index + 1, pages.length, title, logo, headerLabel),
    ),
    logo,
  )
}

const textEncoder = new TextEncoder()

function ascii(value: string): Uint8Array {
  return textEncoder.encode(value)
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    bytes.set(part, offset)
    offset += part.length
  }
  return bytes
}

function assemblePdf(pageStreams: string[], logo: PdfLogo | null): Uint8Array {
  const fontRegularId = 3
  const fontBoldId = 4
  const imageId = logo ? 5 : null
  const firstPageId = logo ? 6 : 5
  const pageIds = pageStreams.map((_, index) => firstPageId + index * 2)
  const contentIds = pageStreams.map((_, index) => firstPageId + index * 2 + 1)
  const objects: Array<Uint8Array | null> = []
  const xobject = imageId ? ` /XObject << /Im1 ${imageId} 0 R >>` : ''

  objects[1] = ascii('<< /Type /Catalog /Pages 2 0 R >>')
  objects[2] = ascii(
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageStreams.length} >>`,
  )
  objects[3] = ascii('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  objects[4] = ascii(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  )

  if (logo && imageId) {
    objects[imageId] = concatBytes([
      ascii(
        `<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.jpeg.length} >>\nstream\n`,
      ),
      logo.jpeg,
      ascii('\nendstream'),
    ])
  }

  pageStreams.forEach((stream, index) => {
    const streamBytes = ascii(stream)
    objects[pageIds[index]] = ascii(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Contents ${contentIds[index]} 0 R /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >>${xobject} >> >>`,
    )
    objects[contentIds[index]] = concatBytes([
      ascii(`<< /Length ${streamBytes.length} >>\nstream\n`),
      streamBytes,
      ascii('\nendstream'),
    ])
  })

  const chunks: Uint8Array[] = [ascii('%PDF-1.4\n')]
  const offsets = new Array<number>(objects.length).fill(0)
  let position = chunks[0].length

  for (let id = 1; id < objects.length; id += 1) {
    const body = objects[id]
    if (!body) throw new Error(`PDF-objekt ${id} saknas.`)
    offsets[id] = position
    const wrapped = concatBytes([ascii(`${id} 0 obj\n`), body, ascii('\nendobj\n')])
    chunks.push(wrapped)
    position += wrapped.length
  }

  let trailer = `xref\n0 ${objects.length}\n0000000000 65535 f \n`
  for (let id = 1; id < objects.length; id += 1) {
    trailer += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`
  }
  trailer += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${position}\n%%EOF\n`
  chunks.push(ascii(trailer))
  return concatBytes(chunks)
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function fileStamp(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day}-${hours}${minutes}`
}

export interface MaterialPdfFile {
  filename: string
  pdf: Uint8Array
  generatedAt: Date
}

export function downloadMaterialSummaryText(
  groups: MaterialGroup[],
  generatedAt = new Date(),
  options?: { heading?: string; filenamePrefix?: string; job?: JobContext },
) {
  const text = formatMaterialSummaryText(groups, generatedAt, options?.heading, options?.job)
  const prefix = options?.filenamePrefix ?? 'seeklabs-materialsammanfattning'
  downloadBlob(
    `${prefix}-${fileStamp(generatedAt)}.txt`,
    new Blob([text], { type: 'text/plain;charset=utf-8' }),
  )
}

export async function createMaterialSummaryPdf(
  groups: MaterialGroup[],
  generatedAt = new Date(),
  options?: { title?: string; filenamePrefix?: string; job?: JobContext },
): Promise<MaterialPdfFile> {
  const title = options?.title ?? 'Materialsammanfattning'
  const prefix = options?.filenamePrefix ?? 'seeklabs-materialsammanfattning'
  const logo = await loadPdfLogo()
  const pdf = buildMaterialSummaryPdf(groups, generatedAt, title, logo, options?.job)
  return {
    filename: `${prefix}-${fileStamp(generatedAt)}.pdf`,
    pdf,
    generatedAt,
  }
}

export async function downloadMaterialSummaryPdf(
  groups: MaterialGroup[],
  generatedAt = new Date(),
  options?: { title?: string; filenamePrefix?: string; job?: JobContext },
): Promise<MaterialPdfFile> {
  const file = await createMaterialSummaryPdf(groups, generatedAt, options)
  downloadBlob(file.filename, new Blob([file.pdf.slice()], { type: 'application/pdf' }))
  return file
}
