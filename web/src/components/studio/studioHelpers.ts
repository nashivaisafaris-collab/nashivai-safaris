export function liveSiteUrl(storefrontHref: string, path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  if (!storefrontHref || storefrontHref === '/') return cleanPath
  return `${storefrontHref.replace(/\/$/, '')}${cleanPath}`
}

export function formatBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes)) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export interface UploadOptimizationInfo {
  originalBytes?: number
  optimizedBytes?: number
  converted?: boolean
  format?: string
  hasPoster?: boolean
}

export function formatUploadOptimization(opt?: UploadOptimizationInfo): string | undefined {
  if (!opt || !opt.originalBytes || !opt.optimizedBytes) return undefined
  const saved = opt.originalBytes - opt.optimizedBytes
  const fmt = opt.format ? opt.format.toUpperCase() : ''
  if (saved > 1024) {
    const pct = Math.round((saved / opt.originalBytes) * 100)
    const parts = [
      `${formatBytes(opt.originalBytes)} → ${formatBytes(opt.optimizedBytes)} (-${pct}%)`,
    ]
    if (opt.converted && fmt) parts.push(`converted to ${fmt}`)
    if (opt.hasPoster) parts.push('poster generated')
    return parts.join(' · ')
  }
  if (opt.converted && fmt) {
    return opt.hasPoster ? `Converted to ${fmt} · poster generated` : `Converted to ${fmt}`
  }
  if (opt.hasPoster) return 'Optimized for streaming · poster generated'
  return undefined
}

export const STUDIO_INPUT_CLASS =
  'h-9 w-full rounded-[4px] border border-[rgba(43,41,38,0.2)] bg-[#FCFBF8] px-3 text-[13.5px] font-normal text-[#1F1D1A] placeholder-[#6E665D] outline-none transition-colors duration-150 focus:border-[#B87352] focus:ring-2 focus:ring-[#B87352]/15'

export const STUDIO_TEXTAREA_CLASS =
  'w-full rounded-[4px] border border-[rgba(43,41,38,0.2)] bg-[#FCFBF8] p-2.5 text-[13.5px] font-normal leading-relaxed text-[#1F1D1A] placeholder-[#6E665D] outline-none transition-colors duration-150 focus:border-[#B87352] focus:ring-2 focus:ring-[#B87352]/15'
