#!/usr/bin/env -S node --experimental-transform-types --disable-warning=ExperimentalWarning
// 跑 examples/ 下所有 .ove 示例，逐个打印标题与输出。
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterpreter } from '../src/node.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dir = resolve(ROOT, 'examples')
const files = readdirSync(dir).filter((f) => f.endsWith('.ove')).sort()

let failed = 0
for (const f of files) {
  console.log(`\n\x1b[1m━━ ${f} ━━\x1b[0m`)
  const interp = createInterpreter({ print: (s) => console.log(s) })
  try {
    interp.run(readFileSync(resolve(dir, f), 'utf-8'))
  } catch (e) {
    failed++
    console.error('  翻车了：' + (e instanceof Error ? e.message : String(e)))
  }
}
console.log(`\n共 ${files.length} 个示例，${failed} 个翻车。`)
process.exit(failed ? 1 : 0)
