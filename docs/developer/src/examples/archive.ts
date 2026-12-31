import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, realpathSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { zipSync } from 'fflate'
import type { Example } from './data'

export function archive(example: Example) {
  // Only package explicitly reviewed paths, including the font licence.
  const files = example.paths.map((path) => {
    const source = resolve(example.directory, path)
    if (
      !lstatSync(source).isFile() ||
      realpathSync(source) !== join(realpathSync(example.directory), path)
    ) {
      throw new Error(`Unsafe example file: ${example.folder}/${path}`)
    }
    const bytes = readFileSync(source)
    return { path, bytes, code: path.endsWith('.woff2') ? undefined : bytes.toString('utf8') }
  })
  const zip = zipSync(
    Object.fromEntries(files.map(({ path, bytes }) => [`${example.folder}/${path}`, bytes])),
    {
      mtime: new Date(2000, 0, 1)
    }
  )
  return { files, zip, sha256: createHash('sha256').update(zip).digest('hex') }
}
