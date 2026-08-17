import { HarnessError } from '@deepseek-ai/dsh-llm'

/** Closed taxonomy of machine-routable document parse error codes. */
export const DOCPARSE_ERROR_CODE_VALUES = [
  'unrecognized-format', 'ambiguous-format', 'format-unavailable', 'duplicate-format',
  'file-not-found', 'not-a-file', 'not-a-directory', 'file-too-large', 'inflated-too-large',
  'malformed-document', 'parse-failed', 'cancelled',
] as const
/** A closed, machine-routable document parse error code. */
export type DocumentParseErrorCode = (typeof DOCPARSE_ERROR_CODE_VALUES)[number]

/** Typed document parse error with a machine-routable closed code and chained cause. */
export class DocumentParseError extends HarnessError {
  constructor(message: string, code: DocumentParseErrorCode, cause?: unknown) {
    super(message, code, { cause })
  }
}
