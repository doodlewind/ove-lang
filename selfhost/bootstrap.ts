// 自举驱动：解释执行编译器编译它自己(stage1)，再用产物编译它自己(stage2)，比对不动点。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { apply } from '../src/eval.ts'
import { createInterpreter } from '../src/node.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const R = readFileSync(resolve(HERE, 'runtime.js'), 'utf-8')
const C = readFileSync(resolve(HERE, 'compiler.ove'), 'utf-8')
const stageDir = resolve(HERE, '.stage')
mkdirSync(stageDir, { recursive: true })

function firstDiff(a: string, b: string): string {
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) {
      const lo = Math.max(0, i - 60)
      return `位置 ${i}：\n  stage1: …${JSON.stringify(a.slice(lo, i + 30))}\n  stage2: …${JSON.stringify(b.slice(lo, i + 30))}`
    }
  }
  return `长度不同：stage1=${a.length}，stage2=${b.length}`
}

console.log('—— 哦语言自举 ——')

// stage0：宿主解释器运行编译器，让它编译自己
const interp = createInterpreter()
interp.run(C)
const compileFn = interp.global.get('编译')
const stage1 = apply(compileFn, [R, C], interp) as string
writeFileSync(resolve(stageDir, 'stage1.js'), stage1)
console.log(`stage1.js 生成（${stage1.length} 字节）—— 解释器编译出的编译器`)

// stage1：运行编译产物，再编译一次
const mod1 = await import(pathToFileURL(resolve(stageDir, 'stage1.js')).href)
const stage2: string = mod1.compile(R, C)
writeFileSync(resolve(stageDir, 'stage2.js'), stage2)
console.log(`stage2.js 生成（${stage2.length} 字节）—— 编译器编译出的编译器`)

// stage2：再跑一遍，确认稳定
const mod2 = await import(pathToFileURL(resolve(stageDir, 'stage2.js')).href)
const stage3: string = mod2.compile(R, C)

if (stage1 === stage2 && stage2 === stage3) {
  console.log('\n✓ 自举不动点达成：stage1 === stage2 === stage3')
  console.log('苟利编译生死以，岂因祸福避趋之——自举成功，哦语言已能闷声编译它自己。')
} else {
  console.error('\n✗ 未达成不动点')
  if (stage1 !== stage2) console.error('stage1 ≠ stage2：\n' + firstDiff(stage1, stage2))
  else console.error('stage2 ≠ stage3：\n' + firstDiff(stage2, stage3))
  process.exit(1)
}
