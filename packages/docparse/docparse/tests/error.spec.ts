import { describe, expect, it } from 'vitest'
import { DOCPARSE_ERROR_CODE_VALUES, DocumentParseError } from '../src/index.ts'

describe('DocumentParseError', () => {
  it('carries machine-routable code, message, and cause', () => {
    const cause = new Error('zip exploded')
    const err = new DocumentParseError('bad zip', 'malformed-document', cause)
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('bad zip')
    expect(err.code).toBe('malformed-document')
    expect(err.cause).toBe(cause)
  })

  it('closes the taxonomy at twelve codes', () => {
    expect(DOCPARSE_ERROR_CODE_VALUES).toEqual([
      'unrecognized-format', 'ambiguous-format', 'format-unavailable', 'duplicate-format',
      'file-not-found', 'not-a-file', 'not-a-directory', 'file-too-large', 'inflated-too-large',
      'malformed-document', 'parse-failed', 'cancelled',
    ])
  })
})
