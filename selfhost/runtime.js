// ===========================================================================
// 哦语言自举运行时 (runtime)。
// 它是编译产物的 JS 底座：数据类型 + 原生函数 (G) + 真值规则 + apply。
// 编译器 compiler.ove 生成的代码全部架在这上面。
// 语义必须与 src/stdlib.ts 对应的子集逐一吻合，否则解释执行与编译执行会分叉，自举不动点。
// 这段文本作为参数注入编译，stage1 / stage2 因此前缀一致。
// ===========================================================================

// —— 数据类型 ——
const NIL = Symbol('空')
class Pair { constructor(a, d) { this.car = a; this.cdr = d } }
const SYMS = new Map()
class Sym {
  constructor(name) { this.name = name }
  static of(name) {
    let s = SYMS.get(name)
    if (!s) { s = new Sym(name); SYMS.set(name, s) }
    return s
  }
}

// —— 构造助手（编译 quote / 列表时用，取短名免与局部 v0.. 撞车）——
const S = (name) => Sym.of(name)
const P = (a, d) => new Pair(a, d)
function L() {
  let l = NIL
  for (let i = arguments.length - 1; i >= 0; i--) l = new Pair(arguments[i], l)
  return l
}
function L2A(v) { const o = []; while (v instanceof Pair) { o.push(v.car); v = v.cdr } return o }
function A2L(a, tail) { let l = tail === undefined ? NIL : tail; for (let i = a.length - 1; i >= 0; i--) l = new Pair(a[i], l); return l }

// —— 真值规则：唯独 false 为假（连 NIL 也是真）——
const truthy = (v) => v !== false

// —— apply：把可调用值套到参数数组上 ——
const A = (fn, args) => fn.apply(null, args)

// —— 原生函数表 G（键为哦语言名字字符串）——
const G = Object.create(null)
const display = (v) => {
  if (v === NIL) return '空'
  if (v === true) return '真'
  if (v === false) return '假'
  if (typeof v === 'number') return String(v)
  if (typeof v === 'string') return v
  if (v instanceof Sym) return v.name
  if (v instanceof Pair) { return '(' + L2A(v).map(display).join(' ') + ')' }
  return String(v)
}
const numErr = (who) => { throw new Error(who + '：需要数字') }
const N = (v, who) => (typeof v === 'number' ? v : numErr(who))
function eqDeep(a, b) {
  if (a instanceof Pair && b instanceof Pair) return eqDeep(a.car, b.car) && eqDeep(a.cdr, b.cdr)
  return a === b
}

G['+'] = function () { const a = arguments; let allNum = true; for (let i = 0; i < a.length; i++) if (typeof a[i] !== 'number') { allNum = false; break } if (allNum) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s } let s = ''; for (let i = 0; i < a.length; i++) s += display(a[i]); return s }
G['-'] = function () { const a = arguments; if (a.length === 0) return 0; if (a.length === 1) return -N(a[0], '-'); let s = N(a[0], '-'); for (let i = 1; i < a.length; i++) s -= N(a[i], '-'); return s }
G['*'] = function () { const a = arguments; let s = 1; for (let i = 0; i < a.length; i++) s *= N(a[i], '*'); return s }
G['/'] = function () { const a = arguments; if (a.length === 1) return 1 / N(a[0], '/'); let s = N(a[0], '/'); for (let i = 1; i < a.length; i++) s /= N(a[i], '/'); return s }
G['取余'] = G['%'] = (a, b) => N(a, '%') % N(b, '%')
G['取整'] = (a) => Math.floor(N(a, '取整'))
G['='] = G['等?'] = function () { const a = arguments; for (let i = 1; i < a.length; i++) if (!eqDeep(a[i], a[0])) return false; return true }
G['<'] = function () { const a = arguments; for (let i = 0; i < a.length - 1; i++) if (!(a[i] < a[i + 1])) return false; return true }
G['>'] = G['高到哪里去了'] = function () { const a = arguments; for (let i = 0; i < a.length - 1; i++) if (!(a[i] > a[i + 1])) return false; return true }
G['<='] = function () { const a = arguments; for (let i = 0; i < a.length - 1; i++) if (!(a[i] <= a[i + 1])) return false; return true }
G['>='] = function () { const a = arguments; for (let i = 0; i < a.length - 1; i++) if (!(a[i] >= a[i + 1])) return false; return true }
G['图样'] = G['非'] = (v) => !truthy(v)
G['同?'] = (a, b) => a === b

G['空?'] = G['没了?'] = (v) => v === NIL
G['数?'] = (v) => typeof v === 'number'
G['串?'] = (v) => typeof v === 'string'
G['符?'] = (v) => v instanceof Sym
G['班子?'] = G['对子?'] = G['序对?'] = (v) => v instanceof Pair

G['搭班子'] = G['续'] = G['cons'] = (a, d) => new Pair(a, d)
G['一把手'] = G['头'] = G['car'] = (p) => { if (!(p instanceof Pair)) throw new Error('一把手：不是班子'); return p.car }
G['下面的'] = G['尾'] = G['cdr'] = (p) => { if (!(p instanceof Pair)) throw new Error('下面的：不是班子'); return p.cdr }
G['列'] = G['list'] = function () { return A2L(Array.prototype.slice.call(arguments)) }
G['清点队伍'] = G['长'] = G['数数'] = (v) => { if (typeof v === 'string') return v.length; let n = 0; while (v instanceof Pair) { n++; v = v.cdr } return n }
G['接'] = G['接上'] = function () { const a = arguments; if (a.length === 0) return NIL; let r = a[a.length - 1]; for (let i = a.length - 2; i >= 0; i--) r = A2L(L2A(a[i]), r); return r }
G['拨乱反正'] = G['翻转'] = (v) => A2L(L2A(v).reverse())
G['查'] = (l, i) => { const arr = L2A(l); if (i < 0 || i >= arr.length) throw new Error('查：下标越界'); return arr[i] }

G['串接'] = G['连起来'] = function () { let s = ''; for (let i = 0; i < arguments.length; i++) { const x = arguments[i]; s += (typeof x === 'string' ? x : display(x)) } return s }
G['串长'] = (s) => String(s).length
G['串取'] = G['取字'] = (s, i) => { const c = String(s)[i]; return c === undefined ? '' : c }
G['串切'] = (s, a, b) => String(s).slice(a, b === undefined ? undefined : b)
G['串裂'] = (s, sep) => A2L(String(s).split(sep))
G['串拼'] = (l, sep) => L2A(l).map(display).join(sep === undefined ? '' : sep)
G['串码'] = (s, i) => String(s).charCodeAt(i)
G['码成串'] = (n) => String.fromCharCode(n)
G['串含?'] = (s, t) => String(s).indexOf(t) >= 0
G['串等?'] = (a, b) => String(a) === String(b)
G['转串'] = G['成串'] = (v) => display(v)
G['串转数'] = (s) => { const n = Number(s); return Number.isNaN(n) ? NIL : n }

G['符名'] = (s) => { if (!(s instanceof Sym)) throw new Error('符名：不是符号'); return s.name }
G['造符'] = (s) => Sym.of(String(s))

G['一声令下'] = G['apply'] = function () { const a = arguments; const fn = a[0]; const mid = Array.prototype.slice.call(a, 1, a.length - 1); const last = L2A(a[a.length - 1]); return fn.apply(null, mid.concat(last)) }
G['扩音器'] = G['喊'] = function () { const parts = []; for (let i = 0; i < arguments.length; i++) parts.push(display(arguments[i])); console.log(parts.join(' ')); return NIL }
G['拿衣服'] = G['翻车'] = (v) => { throw new Error(typeof v === 'string' ? v : display(v)) }
