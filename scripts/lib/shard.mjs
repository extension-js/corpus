// shard.mjs: split one sorted sample list across runners.
//
// A shard is "i/N": the i-th of N parts, counted from 1. Samples are dealt
// round robin over the sorted list, so every part holds the same mix of
// sources and the parts differ by at most one sample.

export function parseShard(text) {
  const match = /^(\d+)\/(\d+)$/.exec(String(text || '').trim())
  if (!match) throw new Error(`--shard takes i/N, for example 2/4. Got "${text}".`)
  const index = Number(match[1])
  const total = Number(match[2])
  if (total < 1 || index < 1 || index > total) {
    throw new Error(`--shard ${text} is out of range: i runs from 1 to N.`)
  }
  return {index, total}
}

export function takeShard(list, shard) {
  if (!shard) return list
  return list.filter((_, position) => position % shard.total === shard.index - 1)
}
