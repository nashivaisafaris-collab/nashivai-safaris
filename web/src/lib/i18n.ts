'use client'

export interface LanguageOption {
  code: string
  flag: string
  label: string
  short: string
  rtl?: boolean
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', flag: 'gb', label: 'English', short: 'EN' },
  { code: 'fr', flag: 'fr', label: 'Français', short: 'FR' },
  { code: 'de', flag: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'es', flag: 'es', label: 'Español', short: 'ES' },
  { code: 'it', flag: 'it', label: 'Italiano', short: 'IT' },
  { code: 'zh', flag: 'cn', label: '简体中文', short: 'ZH' },
  { code: 'ru', flag: 'ru', label: 'Русский', short: 'RU' },
  { code: 'ar', flag: 'sa', label: 'العربية', short: 'AR', rtl: true },
  { code: 'ko', flag: 'kr', label: '한국어', short: 'KO' },
  { code: 'ja', flag: 'jp', label: '日本語', short: 'JA' },
]

export const LANGUAGE_STORAGE_KEY = 'nashivai:preferred-language:v1'

// Map Direction 01 UI labels to keys that already exist in /assets/languages/*.json
const KEY_ALIASES: Record<string, string> = {
  'Safaris': 'Safaris',
  'All Safaris': 'Africa safaris',
  'Map': 'Safari map',
  'Safari Map': 'Safari map',
  'Plan your trip': 'Plan my trip',
  'Plan Your Trip': 'Plan my trip',
  'Field Journal': 'Journal',
  'Saved Safaris': 'Saved trips',
  'Compare': 'Compare trips',
  'Safari Comparison': 'Compare trips',
  'Continue exploring': 'Back to map',
  'Add to my trip': 'Add to my trip',
  'Explore': 'Explore',
  'Clear': 'Clear all',
  'Close': 'Close',
  'Search': 'Search',
  'Menu': 'Menu',
  'Language': 'Language',
  'Six countries': 'All countries',
  'Speak with Nashivai': 'Contact us',
  'Submit safari': 'Send request',
  'Guide': 'Travel guide',
  'Find safaris': 'Safaris',
  "Who's going": 'Who is travelling',
  'Destinations & Seasons': 'Destinations',
  'Experiences & Camps': 'Experiences',
  'Contact Us': 'Contact',
  'Open map': 'Open safari map',
  'Open safari map': 'Open safari map',
  'All Africa': 'All',
  'View': 'View itinerary',
}

const TRANSLATED_ATTRIBUTES = ['title', 'alt', 'placeholder', 'aria-label'] as const

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

type Dict = Record<string, string>

interface OriginalRecord {
  [key: string]: { source: string; output: string }
}

const originals = new WeakMap<Node, OriginalRecord>()
const dictCache = new Map<string, Dict>()

let activeCode = 'en'
let activeDict: Dict | null = null
let observer: MutationObserver | null = null

function lookupDict(key: string): string {
  if (!activeDict) return key
  if (Object.prototype.hasOwnProperty.call(activeDict, key)) {
    return activeDict[key]
  }
  const alias = KEY_ALIASES[key]
  if (alias && Object.prototype.hasOwnProperty.call(activeDict, alias)) {
    return activeDict[alias]
  }
  return key
}

export function translateText(source: string): string {
  if (!activeDict || !source) return source
  const text = source.trim().replace(/\s+/g, ' ')
  if (!text) return source

  // Direct hit or alias hit
  const direct = lookupDict(text)
  if (direct !== text) return direct

  // "N safaris" / "N days" / "N places" / "N reserves"
  const numMatch = text.match(
    /^(\d+(?:[–-]\d+|\+)?)\s+(safaris?|trips?|days?|places?|reserves?|adults?|children|child|travellers?|guests|months|countries|country|selected|nights?|itineraries|itinerary)$/i,
  )
  if (numMatch) {
    const [, count, rawNoun] = numMatch
    const noun = rawNoun.toLowerCase() === 'reserves' ? 'places' : rawNoun.toLowerCase() === 'reserve' ? 'place' : rawNoun.toLowerCase()
    const translated = lookupDict(noun)
    if (translated !== noun) {
      return `${count}${/^(zh|ja|ko)$/.test(activeCode) ? '' : ' '}${translated}`
    }
  }

  // "Day N"
  const dayMatch = text.match(/^Day\s+(\d+)$/i)
  if (dayMatch) {
    const d = dayMatch[1]
    if (activeCode === 'zh') return `第${d}天`
    if (activeCode === 'ja') return `${d}日目`
    if (activeCode === 'ko') return `${d}일차`
    const word = lookupDict('Day')
    return `${word} ${d}`
  }

  // "From $X pp"
  if (text.startsWith('From $')) {
    return `${lookupDict('From')}${text.slice(4)}`
  }

  // "Explore N safaris"
  const exploreMatch = text.match(/^Explore\s+(\d+)\s+safaris?$/i)
  if (exploreMatch) {
    return `${lookupDict('Explore')} ${exploreMatch[1]} ${lookupDict('safaris')}`
  }

  // "N safaris visit here"
  const visitMatch = text.match(/^(\d+)\s+(?:safaris?|itineraries)\s+visit\s+here$/i)
  if (visitMatch) {
    return `${visitMatch[1]} ${lookupDict('safaris')}`
  }

  // "Label (N)"
  const countParen = text.match(/^(.+)\s+\((\d+)\)$/)
  if (countParen) {
    const base = lookupDict(countParen[1])
    if (base !== countParen[1]) return `${base} (${countParen[2]})`
  }

  // Month names
  if (MONTH_NAMES.includes(text)) {
    const monthIndex = MONTH_NAMES.indexOf(text)
    try {
      return new Date(2026, monthIndex, 1).toLocaleDateString(activeCode, { month: 'long' })
    } catch {
      return text
    }
  }

  // Middle-dot separated chips ("Tanzania · 4 days")
  if (text.includes(' · ')) {
    const parts = text.split(' · ')
    const mapped = parts.map((p) => translateText(p))
    if (mapped.some((p, i) => p !== parts[i])) return mapped.join(' · ')
  }

  return source
}

function translateNodeValue(node: Node, attr = '') {
  const isAttr = Boolean(attr)
  const el = isAttr ? (node as Element) : null
  const value = isAttr ? el?.getAttribute(attr) : (node as CharacterData).data
  if (!value) return

  const record = originals.get(node) || {}
  const prev = record[attr]
  const source = prev?.output === value ? prev.source : value
  const trimmed = source.trim()
  if (!trimmed) return

  const output = activeDict ? source.replace(trimmed, () => translateText(trimmed)) : source
  if (value === output) return

  record[attr] = { source, output }
  originals.set(node, record)
  if (isAttr && el) el.setAttribute(attr, output)
  else (node as CharacterData).data = output
}

function walkTree(node: Node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentElement
    if (!parent || parent.closest('textarea, input, script, style, code, pre, [translate="no"]')) return
    translateNodeValue(node)
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return
  const el = node as Element
  if (el.closest('[translate="no"], script, style, code, pre')) return
  for (const attr of TRANSLATED_ATTRIBUTES) {
    if (el.hasAttribute(attr)) translateNodeValue(el, attr)
  }
  if (el.matches('svg, textarea, input, img, video, canvas')) return
  for (const child of Array.from(el.childNodes)) {
    walkTree(child)
  }
}

export function reapplyLanguage() {
  if (typeof document === 'undefined') return
  observer?.disconnect()

  const langOpt = LANGUAGES.find((l) => l.code === activeCode) || LANGUAGES[0]
  document.documentElement.lang = langOpt.code
  document.documentElement.dir = langOpt.rtl ? 'rtl' : 'ltr'

  if (document.body) {
    walkTree(document.body)
  }

  if (activeDict && document.body) {
    if (!observer) {
      observer = new MutationObserver((changes) => {
        if (!activeDict) return
        for (const change of changes) {
          if (change.type === 'attributes' && change.attributeName) {
            translateNodeValue(change.target, change.attributeName)
          } else if (change.type === 'characterData') {
            walkTree(change.target)
          } else {
            change.addedNodes.forEach((n) => {
              if (n.isConnected) walkTree(n)
            })
          }
        }
        observer?.takeRecords()
      })
    }
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: [...TRANSLATED_ATTRIBUTES],
    })
  }
}

export async function loadAndApplyLanguage(code: string): Promise<boolean> {
  const normalized = LANGUAGES.some((l) => l.code === code) ? code : 'en'
  if (normalized === 'en') {
    activeCode = 'en'
    activeDict = null
    reapplyLanguage()
    return true
  }

  let dict = dictCache.get(normalized)
  if (!dict) {
    const res = await fetch(`/assets/languages/${normalized}.json`)
    if (!res.ok) return false
    dict = (await res.json()) as Dict
    dictCache.set(normalized, dict)
  }

  activeCode = normalized
  activeDict = dict
  reapplyLanguage()
  return true
}
