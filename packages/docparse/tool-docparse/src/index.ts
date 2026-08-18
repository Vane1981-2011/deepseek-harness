/**
 * Model-facing `parse_document` and `scan_documents` tools over `ctx.docparse`.
 * This package owns the schemas, request-bound validation, and presentation,
 * never the format adapters or the parse/scan assembly, which live in the
 * capability seam. Enablement controls tool registration; execution forwards
 * the caller signal to the seam.
 * @module @deepseek-ai/dsh-tool-docparse
 */

import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { DOCUMENT_FORMAT_IDS } from '@deepseek-ai/dsh-docparse'
import type { DirectoryScanResult, ParsedDocument } from '@deepseek-ai/dsh-docparse'
import { defineTool } from '@deepseek-ai/dsh-tools'
import type { InferValue, ValueSchemaSpec } from '@deepseek-ai/dsh-tools'
import { renderDocument, renderScan } from './render.ts'

/** Cordis plugin name used by loader diagnostics. */
export const name = 'tool-docparse'

/** Services required by the docparse tool suite. */
export const inject = ['tools', 'docparse']

/** Plugin config: which docparse tools to register. */
export interface Config {
  /** Register `parse_document`. Defaults to true. */
  parse?: boolean
  /** Register `scan_documents`. Defaults to true. */
  scan?: boolean
}

export const Config: z<Config> = z.object({
  parse: z.boolean().default(true),
  scan: z.boolean().default(true),
})

/** Reject a non-positive-integer request bound before it reaches the seam. */
function assertPositiveInteger(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`tool-docparse: ${name} must be a positive integer`)
  }
}

/** Reject a negative (or fractional) `blockOffset` before it reaches the seam. */
function assertNonNegative(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`tool-docparse: ${name} must be non-negative`)
  }
}

/** JSON-schema projection of the `parse_document` canonical value. */
const parseDocumentOutputSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    file: {
      type: 'object',
      additionalProperties: false,
      properties: {
        path: { type: 'string', required: true },
        format: { type: 'string', required: true },
        detectedBy: { type: 'string', enum: ['extension', 'magic', 'explicit'], required: true },
        sizeBytes: { type: 'number', required: true },
      },
      required: true,
    },
    metadata: { type: 'object', additionalProperties: true, required: true },
    outline: {
      type: 'array',
      required: true,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          level: { type: 'number', required: true },
          text: { type: 'string', required: true },
        },
      },
    },
    blocks: {
      type: 'array',
      required: true,
      items: {
        type: 'object',
        additionalProperties: true,
        properties: {
          kind: { type: 'string', required: true },
        },
      },
    },
    chunk: {
      type: 'object',
      additionalProperties: false,
      properties: {
        offset: { type: 'number', required: true },
        nextOffset: { type: 'number', required: true },
        hasMore: { type: 'boolean', required: true },
      },
      required: true,
    },
    stats: {
      type: 'object',
      additionalProperties: false,
      properties: {
        charCount: { type: 'number', required: true },
        blockCount: { type: 'number', required: true },
      },
      required: true,
    },
    truncated: { type: 'boolean', required: true },
    warnings: {
      type: 'array',
      required: true,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          code: { type: 'string', required: true },
          message: { type: 'string', required: true },
          location: { type: 'string' },
        },
      },
    },
  },
} satisfies ValueSchemaSpec

/** JSON-schema projection of the `scan_documents` canonical value. */
const scanDocumentsOutputSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    root: { type: 'string', required: true },
    totals: {
      type: 'object',
      additionalProperties: false,
      properties: {
        files: { type: 'number', required: true },
        parsed: { type: 'number', required: true },
        failed: { type: 'number', required: true },
        totalBytes: { type: 'number', required: true },
      },
      required: true,
    },
    files: {
      type: 'array',
      required: true,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          path: { type: 'string', required: true },
          format: { type: 'string', required: true },
          sizeBytes: { type: 'number', required: true },
          status: { type: 'string', enum: ['ok', 'error'], required: true },
          summary: { type: 'string' },
          error: { type: 'string' },
        },
      },
    },
    truncated: { type: 'boolean', required: true },
  },
} satisfies ValueSchemaSpec

/** The schema-inferred canonical value for `parse_document`. */
type ParsedDocumentValue = InferValue<typeof parseDocumentOutputSchema>
/** The schema-inferred canonical value for `scan_documents`. */
type DirectoryScanResultValue = InferValue<typeof scanDocumentsOutputSchema>

/**
 * Register the enabled docparse tools. `parse`/`scan` default to true; a
 * product that wants only one disables the other in config. The tools'
 * registrations are effect-scoped, so no manual teardown is needed.
 */
export function apply(ctx: Context, config: Config): void {
  if (config.parse) {
    ctx.tools.register(defineTool({
      name: 'parse_document',
      description: 'Parse a local document (markdown, pdf, docx, xlsx, csv, json, xml, html, txt, rtf, odt) into structured JSON: outline, blocks with inline formatting, tables, and code languages. Page through large files with blockOffset using the returned nextOffset.',
      parameters: {
        path: { type: 'string', required: true, description: 'Absolute path of the file to parse.' },
        format: { type: 'string', enum: [...DOCUMENT_FORMAT_IDS], description: 'Document format; auto-detected when omitted.' },
        blockOffset: { type: 'number', description: 'First block index to return (paging).' },
        maxBlocks: { type: 'number', description: 'Upper bound on returned blocks.' },
        maxBlockChars: { type: 'number', description: 'Upper bound on returned characters.' },
      },
      output: {
        schema: parseDocumentOutputSchema,
        render: (_args, value) => [{ type: 'text', text: renderDocument(value as unknown as ParsedDocument) }],
      },
      async execute(args, exec) {
        if (args.blockOffset !== undefined) assertNonNegative('blockOffset', args.blockOffset)
        if (args.maxBlocks !== undefined) assertPositiveInteger('maxBlocks', args.maxBlocks)
        if (args.maxBlockChars !== undefined) assertPositiveInteger('maxBlockChars', args.maxBlockChars)
        return await ctx.docparse.parse(args, exec.signal) as unknown as ParsedDocumentValue
      },
      presentCall: args => ({ card: 'generic', title: 'parse_document', locations: [{ path: args.path }] }),
      presentResult: (_args, result) => ({ card: 'generic', content: result.content }),
    }))
  }
  if (config.scan) {
    ctx.tools.register(defineTool({
      name: 'scan_documents',
      description: 'Recursively scan a directory and report every supported document with its detected format, size, and a one-line summary. Per-file failures do not stop the batch.',
      parameters: {
        directory: { type: 'string', required: true, description: 'Absolute directory to scan.' },
        recursive: { type: 'boolean', description: 'Recurse into subdirectories; defaults to true.' },
        patterns: { type: 'array', items: { type: 'string' }, description: 'Extension suffixes (md, .docx) or globs (*.md, **/*.md).' },
        maxFiles: { type: 'number', description: 'Upper bound on reported files.' },
      },
      output: {
        schema: scanDocumentsOutputSchema,
        render: (_args, value) => [{ type: 'text', text: renderScan(value as unknown as DirectoryScanResult) }],
      },
      async execute(args, exec) {
        if (args.maxFiles !== undefined) assertPositiveInteger('maxFiles', args.maxFiles)
        return await ctx.docparse.scan(args, exec.signal) as unknown as DirectoryScanResultValue
      },
      presentCall: () => ({ card: 'generic', title: 'scan_documents' }),
      presentResult: (_args, result) => ({ card: 'generic', content: result.content }),
    }))
  }
}
