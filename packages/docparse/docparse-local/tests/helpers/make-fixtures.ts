/**
 * Build minimal DOCX and ODT zip packages in memory so tests never commit
 * opaque binary files. Both helpers use fflate `zipSync`, which mirrors the
 * zip central directory that `zipUncompressedSize` and the parsers read back.
 * @module @deepseek-ai/dsh-docparse-local/test-helpers/make-fixtures
 */

import { strToU8, zipSync } from 'fflate'

/**
 * Assemble a minimal DOCX package: a `Heading1`-styled paragraph ("Title"), a
 * paragraph with one bold run ("bold text"), and a 2x2 table whose first row is
 * marked as the header row.
 * @returns the complete DOCX package as a byte buffer.
 */
export function makeDocx(): Buffer {
  const files = {
    '[Content_Types].xml': strToU8([
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
      '</Types>',
    ].join('')),
    '_rels/.rels': strToU8([
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>',
      '</Relationships>',
    ].join('')),
    'word/document.xml': strToU8([
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
      '<w:body>',
      '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Title</w:t></w:r></w:p>',
      '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>bold text</w:t></w:r></w:p>',
      '<w:tbl>',
      '<w:tr><w:trPr><w:tblHeader/></w:trPr><w:tc><w:p><w:r><w:t>a</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>b</w:t></w:r></w:p></w:tc></w:tr>',
      '<w:tr><w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2</w:t></w:r></w:p></w:tc></w:tr>',
      '</w:tbl>',
      '</w:body>',
      '</w:document>',
    ].join('')),
  }
  return Buffer.from(zipSync(files))
}

/** Fixed ODT `META-INF/manifest.xml`, shared by every `makeOdt*` fixture. */
const ODT_MANIFEST = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">',
  '<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>',
  '<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>',
  '</manifest:manifest>',
].join('')

/**
 * Assemble an ODT package from the given `content.xml` text plus the fixed
 * mimetype and manifest entries. Pass `undefined` for `contentXml` to build a
 * package that omits the content.xml entry (a malformed package).
 * @param contentXml - the `content.xml` text, or undefined to omit the entry.
 * @returns the complete ODT package as a byte buffer.
 */
export function makeOdtWithContent(contentXml?: string): Buffer {
  const files: Record<string, Uint8Array> = {
    mimetype: strToU8('application/vnd.oasis.opendocument.text'),
    'META-INF/manifest.xml': strToU8(ODT_MANIFEST),
  }
  if (contentXml !== undefined) files['content.xml'] = strToU8(contentXml)
  return Buffer.from(zipSync(files))
}

/**
 * Assemble a minimal ODT package: a level-1 heading ("Title"), a paragraph with
 * a bold span ("bold") and an italic span ("italic"), and a 2x2 table whose
 * first row is declared the header row.
 * @returns the complete ODT package as a byte buffer.
 */
export function makeOdt(): Buffer {
  return makeOdtWithContent([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" office:version="1.2">',
    '<office:body>',
    '<office:text>',
    '<text:h text:outline-level="1">Title</text:h>',
    '<text:p><text:span text:style-name="Bold">bold</text:span><text:span text:style-name="Italic">italic</text:span></text:p>',
    '<table:table>',
    '<table:table-header-rows><table:table-row><table:table-cell><text:p>a</text:p></table:table-cell><table:table-cell><text:p>b</text:p></table:table-cell></table:table-row></table:table-header-rows>',
    '<table:table-row><table:table-cell><text:p>1</text:p></table:table-cell><table:table-cell><text:p>2</text:p></table:table-cell></table:table-row>',
    '</table:table>',
    '</office:text>',
    '</office:body>',
    '</office:document-content>',
  ].join(''))
}
