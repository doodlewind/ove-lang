/// <reference types="vite/client" />
// 让 TypeScript 认得 Vite 的 `?raw` 后缀导入（如 prelude.ove?raw）。
declare module '*.ove?raw' {
  const src: string
  export default src
}
