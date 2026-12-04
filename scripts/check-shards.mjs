#!/usr/bin/env node
// check-shards.mjs: prove that N shards build every sample exactly once.
//
// Asks run-matrix.mjs for its own selection, whole and per shard, so the
// check reads the list the build reads. Any other flag is passed through.
//
//   node scripts/check-shards.mjs --total 4 --tier all --install --browsers safari
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const argv = process.argv.slice(2)
const at = argv.indexOf('--total')
const total = at >= 0 ? Number(argv[at + 1]) : 0
if (!Number.isInteger(total) || total < 1) {
  console.error('check-shards: --total N is required, a whole number of at least 1.')
  process.exit(2)
}
const passthrough = argv.filter((_, i) => i !== at && i !== at + 1)
const runMatrix = path.join(path.dirname(fileURLToPath(import.meta.url)), 'run-matrix.mjs')

function selection(extra) {
  const r = spawnSync(process.execPath, [runMatrix, ...passthrough, ...extra, '--list'], {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024})
  if (r.status !== 0) {
    console.error(r.stderr || r.stdout)
    process.exit(r.status || 1)
  }
  return r.stdout.split('\n').filter(Boolean)
}

const whole = selection([])
const seen = new Map()
const sizes = []
for (let i = 1; i <= total; i++) {
  const part = selection(['--shard', `${i}/${total}`])
  sizes.push(part.length)
  for (const id of part) seen.set(id, (seen.get(id) || 0) + 1)
}
const missing = whole.filter((id) => !seen.has(id))
const repeated = [...seen].filter(([, n]) => n > 1).map(([id]) => id)
const extra = [...seen.keys()].filter((id) => !whole.includes(id))

console.log(`${whole.length} samples, ${total} shards of ${sizes.join(', ')}`)
if (missing.length || repeated.length || extra.length) {
  if (missing.length) console.error(`In no shard: ${missing.join(', ')}`)
  if (repeated.length) console.error(`In more than one shard: ${repeated.join(', ')}`)
  if (extra.length) console.error(`Not in the whole list: ${extra.join(', ')}`)
  process.exit(1)
}
if (whole.length === 0) {
  console.error('check-shards: the selection is empty, so there is nothing to split.')
  process.exit(1)
}
