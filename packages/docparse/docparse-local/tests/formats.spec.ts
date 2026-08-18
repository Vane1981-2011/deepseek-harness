import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { DOCUMENT_FORMAT_IDS } from '@deepseek-ai/dsh-docparse'
import { LOCAL_FORMATS } from '../src/formats.ts'
import { makeDocx, makeOdt } from './helpers/make-fixtures.ts'

let tmpDir = ''
let docxPath = ''
let odtPath = ''
let xlsxPath = ''

beforeAll(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'docparse-formats-'))
  docxPath = join(tmpDir, 'sample.docx')
  odtPath = join(tmpDir, 'sample.odt')
  xlsxPath = join(tmpDir, 'sample.xlsx')
  await writeFile(docxPath, makeDocx())
  await writeFile(odtPath, makeOdt())
  await writeFile(xlsxPath, Buffer.from(zipSync({ 'xl/workbook.xml': strToU8('<sheet/>') })))
})

afterAll(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

describe('LOCAL_FORMATS', () => {
  it('declares the eleven documented format ids in order', () => {
    expect(LOCAL_FORMATS.map(format => format.id)).toEqual([...DOCUMENT_FORMAT_IDS])
  })
})

describe('zip format detection', () => {
  it('disambiguates the shared zip magic through central-directory entry names', async () => {
    const docx = LOCAL_FORMATS.find(format => format.id === 'docx')
    const xlsx = LOCAL_FORMATS.find(format => format.id === 'xlsx')
    const odt = LOCAL_FORMATS.find(format => format.id === 'odt')
    if (docx?.detect === undefined || xlsx?.detect === undefined || odt?.detect === undefined) {
      throw new Error('zip formats must declare a detect hook')
    }

    expect(await docx.detect(docxPath)).toBe(true)
    expect(await xlsx.detect(docxPath)).toBe(false)
    expect(await odt.detect(docxPath)).toBe(false)

    expect(await odt.detect(odtPath)).toBe(true)
    expect(await xlsx.detect(xlsxPath)).toBe(true)
  })

  it('returns false for a missing or unreadable file instead of throwing', async () => {
    const docx = LOCAL_FORMATS.find(format => format.id === 'docx')
    if (docx?.detect === undefined) throw new Error('docx must declare a detect hook')
    expect(await docx.detect(join(tmpDir, 'missing.docx'))).toBe(false)
  })
})
