const HEX_RE = /^#(?:([0-9a-f])([0-9a-f])([0-9a-f])|([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2}))$/i

function parseHex(hex: string): [number, number, number] {
  const normalized = hex.trim()
  const match = normalized.match(HEX_RE)
  if (!match) throw new Error(`非法 hex 颜色: ${hex}`)
  if (match[4]) {
    return [
      Number.parseInt(match[4], 16),
      Number.parseInt(match[5], 16),
      Number.parseInt(match[6], 16),
    ]
  }
  return [
    Number.parseInt(`${match[1]}${match[1]}`, 16),
    Number.parseInt(`${match[2]}${match[2]}`, 16),
    Number.parseInt(`${match[3]}${match[3]}`, 16),
  ]
}

function toHex(rgb: [number, number, number]): string {
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

/**
 * sRGB 通道线性混色，weight 为 base 的占比，输出按 8-bit 四舍五入。
 * 与 CSS `color-mix(in srgb, <base> weight%, <other>)` 的量化结果一致。
 */
export function mixHex(base: string, other: string, weight: number): string {
  if (!Number.isFinite(weight) || weight < 0 || weight > 1) {
    throw new Error(`混色权重必须在 0..1 之间: ${weight}`)
  }
  const a = parseHex(base)
  const b = parseHex(other)
  return toHex([
    Math.round(a[0] * weight + b[0] * (1 - weight)),
    Math.round(a[1] * weight + b[1] * (1 - weight)),
    Math.round(a[2] * weight + b[2] * (1 - weight)),
  ])
}

/** 输出 `r, g, b` 三元组，用于 CSS `rgba(var(--...-rgb), alpha)` */
export function hexToRgb(hex: string): string {
  return parseHex(hex).join(', ')
}
