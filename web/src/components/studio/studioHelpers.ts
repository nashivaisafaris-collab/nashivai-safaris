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

export const STUDIO_INPUT_CLASS =
  'h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 text-[13px] text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]'

export const STUDIO_TEXTAREA_CLASS =
  'w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 p-2.5 text-[13px] font-light leading-relaxed text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]'
