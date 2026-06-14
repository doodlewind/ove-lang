/// <reference types="vite/client" />
// 让 TypeScript 认得 Vite 的 `?raw` 后缀导入（如 prelude.mo?raw）。
declare module '*.mo?raw' {
  const src: string
  export default src
}
