// 自举测试：(1) 不动点 stage1===stage2；(2) 编译产物跑出正确结果。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { apply } from '../src/eval.ts'
import type { Val } from '../src/data.ts'
import { Closure } from '../src/data.ts'
import { createInterpreter } from '../src/node.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const R = readFileSync(resolve(ROOT, 'selfhost/runtime.js'), 'utf-8')
const C = readFileSync(resolve(ROOT, 'selfhost/compiler.ove'), 'utf-8')
const stageDir = resolve(ROOT, 'selfhost/.stage')

let compileFn: Closure
let interp: ReturnType<typeof createInterpreter>

beforeAll(() => {
  mkdirSync(stageDir, { recursive: true })
  interp = createInterpreter()
  interp.run(C)
  compileFn = interp.global.get('编译') as Closure
})

// 用 stage0（解释器里的编译器）把一段哦语言编译成 JS
const compile = (src: string): string => apply(compileFn, [R, src] as Val[], interp) as string

// 编译一段程序、写盘、import，返回它的 G（顶层 钦点 都在里面）
let modSeq = 0
async function evalCompiled(src: string): Promise<Record<string, unknown>> {
  const js = compile(src)
  const file = resolve(stageDir, `t${modSeq++}.mjs`)
  writeFileSync(file, js)
  const mod = await import(pathToFileURL(file).href + `?v=${Date.now()}`)
  return mod.G as Record<string, unknown>
}

describe('自举不动点', () => {
  it('stage1 === stage2（编译器逐字节编译它自己）', async () => {
    const stage1 = compile(C)
    writeFileSync(resolve(stageDir, 'stage1.js'), stage1)
    const mod1 = await import(pathToFileURL(resolve(stageDir, 'stage1.js')).href)
    const stage2 = (mod1.compile as (r: string, c: string) => string)(R, C)
    expect(stage2).toBe(stage1)
  })
})

describe('编译产物跑出正确结果', () => {
  it('斐波那契', async () => {
    const G = await evalCompiled('(钦点 (斐 n) (资辞吗 (< n 2) n (+ (斐 (- n 1)) (斐 (- n 2)))))\n(钦点 答案 (斐 20))')
    expect(G['答案']).toBe(6765)
  })
  it('划定 / 续命 / 改口 求和', async () => {
    const G = await evalCompiled(
      '(钦点 答案 (划定 ((i 0) (s 0)) (续命 (< i 101) (改口 s (+ s i)) (改口 i (+ i 1))) s))',
    )
    expect(G['答案']).toBe(5050)
  })
  it('字符串拼接（苟利国家）', async () => {
    const G = await evalCompiled('(钦点 答案 (+ "苟" "利" "国家"))')
    expect(G['答案']).toBe('苟利国家')
  })
  it('要看情况 / 而且还 / 要么', async () => {
    const G = await evalCompiled(
      '(钦点 (类型 n) (要看情况 ((而且还 (> n 0) (< n 10)) "个位") ((要么 (= n 0) 假) "零") (默认 "大")))\n' +
        '(钦点 答案 (列 (类型 5) (类型 0) (类型 99)))',
    )
    // 返回的是运行时 Pair 链；逐项核对
    const arr: string[] = []
    let cur = G['答案'] as { car: string; cdr: unknown } | symbol
    while (typeof cur === 'object' && cur !== null && 'car' in (cur as object)) {
      const p = cur as { car: string; cdr: unknown }
      arr.push(p.car)
      cur = p.cdr as typeof cur
    }
    expect(arr).toEqual(['个位', '零', '大'])
  })
  it('可变参数 & rest', async () => {
    const G = await evalCompiled('(钦点 (打包 头 & 余) (搭班子 头 余))\n(钦点 答案 (打包 1 2 3 4))')
    // (1 2 3 4) 的 Pair 链
    let cur = G['答案'] as { car: number; cdr: unknown }
    const arr: number[] = []
    while (cur && typeof cur === 'object' && 'car' in cur) {
      arr.push(cur.car)
      cur = cur.cdr as typeof cur
    }
    expect(arr).toEqual([1, 2, 3, 4])
  })
})
