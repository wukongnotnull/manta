import { createReadStream, existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  MANTA_PLUGIN_MANIFEST_FILENAME,
  PLUGIN_MANIFEST_FILENAME,
  PLUGIN_MANIFEST_FILENAMES
} from '../../../shared/plugins/manifest/plugin-manifest'
import { withoutByteOrderMark } from '../../../shared/text/byte-order-mark'

// Bound startup/preview metadata reads independently of artifact payload sizes.
export const PLUGIN_MANIFEST_MAX_BYTES = 1024 * 1024

export function resolvePluginManifestFilename(rootDir: string): string {
  return (
    PLUGIN_MANIFEST_FILENAMES.find((name) => existsSync(join(rootDir, name))) ??
    MANTA_PLUGIN_MANIFEST_FILENAME
  )
}

export function hasPluginManifestFile(rootDir: string): boolean {
  return PLUGIN_MANIFEST_FILENAMES.some((name) => existsSync(join(rootDir, name)))
}

/** The manifest text with any BOM kept, for strict checks that must reject what older Orca cannot read. */
export async function readPluginManifestFileText(rootDir: string): Promise<string> {
  const filename =
    PLUGIN_MANIFEST_FILENAMES.find((name) => existsSync(join(rootDir, name))) ??
    PLUGIN_MANIFEST_FILENAME
  const chunks: Buffer[] = []
  let totalBytes = 0
  const stream = createReadStream(join(rootDir, filename))
  for await (const chunk of stream) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    totalBytes += bytes.byteLength
    if (totalBytes > PLUGIN_MANIFEST_MAX_BYTES) {
      throw new Error(`${filename} exceeds ${PLUGIN_MANIFEST_MAX_BYTES} bytes`)
    }
    chunks.push(bytes)
  }
  return Buffer.concat(chunks, totalBytes).toString('utf8')
}

export async function readPluginManifestText(rootDir: string): Promise<string> {
  // Why strip here: every caller parses this text as JSON, and an editor's BOM is not a syntax error.
  return withoutByteOrderMark(await readPluginManifestFileText(rootDir))
}
