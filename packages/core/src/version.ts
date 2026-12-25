/**
 * 库版本 — 唯一真相源为 packages/core/package.json
 * 文档顶栏 / SCHEMA_UI_VERSION 均从此导出，禁止再手写字面量。
 */
import pkg from '../package.json'

/** 与 npm 包 `@apform-ui/core` version 同步 */
export const SCHEMA_UI_VERSION: string = pkg.version

/** Element Plus fork 基准 */
export const EP_FORK_BASE = pkg._ep_fork_base

/** Fork 基准日期 */
export const EP_FORK_DATE = pkg._ep_fork_date

/** Validated Element Plus peer versions, independent of the original baseline. */
export const EP_SUPPORTED_VERSIONS: readonly string[] = pkg.peerDependencies['element-plus'].split(' || ')
