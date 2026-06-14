// 膜法关键字总表 —— 膜语言 2.0 的特殊形式名字集中在此，方便统一演化。
// 灵魂关键字（1.0 传承）：钦点 / 奉告 / 资辞吗 / 闷声 / 表态 / 蛤
// 设计原则：S-表达式同像性的现代 Lisp，关键字皆取自膜蛤 / 江选 / 谈笑风生的梗，主题自洽。
//
// 四条语义主线（见 DESIGN.md）：
//   · “闷声发大财”四件套 = quote 家族：闷声 / 基本闷声 / 发大财 / 发大财全都给
//   · “续命” = 循环
//   · “too young 系列” = 图样(not) / 拿衣服(raise)
//   · “搭班子配队伍” = 数据结构

export const SF = {
  /** define — “钦点”：钦点接班人，把名字定下来 */
  DEFINE: '钦点',
  /** lambda — “奉告”：无可奉告，给你一个不肯透露内部的函数 */
  LAMBDA: '奉告',
  /** if — “资辞吗”：谐音“支持吗”，条件分流 */
  IF: '资辞吗',
  /** begin/do — “表态”：依次表态，返回最后一句 */
  BEGIN: '表态',
  /** quote — “闷声”：闷声发大财，压住不求值 */
  QUOTE: '闷声',
  /** quasiquote — “基本闷声”：基本上闷声、留口子 */
  QUASI: '基本闷声',
  /** unquote — “发大财”：压住之后，到这里就求值放出来 */
  UNQUOTE: '发大财',
  /** unquote-splicing — “发大财全都给”：把列表整个铺开倾囊给出 */
  SPLICE: '发大财全都给',
  /** let — “划定”：划定范围，把名字圈进作用域（顺序绑定，可见前者） */
  LET: '划定',
  /** set! — “改口”：改变已绑定的值，破坏性 */
  SET: '改口',
  /** cond — “要看情况”：多分支按情况走 */
  COND: '要看情况',
  /** cond/match 的兜底分支 — “默认”：默认通过 */
  ELSE: '默认',
  /** match — “对号入座”：把值对到对应模式的坑里 */
  MATCH: '对号入座',
  /** defmacro — “传授膜法”：定义即传授，宏是真·膜法 */
  DEFMACRO: '传授膜法',
  /** and — “而且还”：短路与 */
  AND: '而且还',
  /** or — “要么”：短路或 */
  OR: '要么',
  /** while/loop — “续命”：续一秒，循环到条件断了 */
  WHILE: '续命',
  /** try — “扛下来”：先扛下来试一把 */
  TRY: '扛下来',
  /** catch 子句 — “兜着”：出了事我兜底 */
  CATCH: '兜着',
  /** import — “接见”：会见外宾，接见进来 */
  IMPORT: '接见',
  /** export — “接班”：培养接班人，交出去 */
  EXPORT: '接班',
} as const

// 字面量关键字（编辑权衡：保留干净可预测的 真/假/空 为正统）
export const LIT = {
  TRUE: '真',
  FALSE: '假',
  NIL: '空',
} as const

// 模式匹配里的通配符 “_”，以及 rest 模式分隔符 “&”
export const PAT = {
  WILDCARD: '_',
  REST: '&',
} as const

// 阅读器糖：' ` ~ ~@ 展开到的特殊形式
export const READER_SUGAR: Record<string, string> = {
  "'": SF.QUOTE,
  '`': SF.QUASI,
  '~': SF.UNQUOTE,
  '~@': SF.SPLICE,
}

// 所有作为特殊形式被求值器识别的名字（用于校验 / 语法高亮）
export const SPECIAL_FORMS = new Set<string>(Object.values(SF))
