import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import en from './en.js'
import pt from './pt.js'
import { translate } from './lang.js'
import { formatDate, formatTime } from '../lib/dates.js'

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return sourceFiles(p)
    return /\.(jsx?|tsx?)$/.test(f) && !f.includes('.test.') ? [p] : []
  })
}

describe('i18n dictionaries', () => {
  it('English and Portuguese have exactly the same keys', () => {
    const enKeys = Object.keys(en).sort()
    const ptKeys = Object.keys(pt).sort()
    expect(ptKeys.filter((k) => !en[k])).toEqual([])
    expect(enKeys.filter((k) => !pt[k])).toEqual([])
  })

  it('every static key used in the code exists', () => {
    const used = new Set()
    for (const file of sourceFiles(join(__dirname, '..'))) {
      const src = readFileSync(file, 'utf8')
      for (const m of src.matchAll(/\b(?:t|translate)\('([a-zA-Z0-9_.]+)'/g)) used.add(m[1])
      for (const m of src.matchAll(/'((?:nav|plan\.f|activity|lp\.pv|service|status)\.[a-zA-Z_]+)'/g)) used.add(m[1])
    }
    expect([...used].filter((k) => !(k in en))).toEqual([])
  })

  it('interpolates params and falls back to English', () => {
    expect(translate('dash.hi', { name: 'Ana' }, 'pt')).toBe('Olá, Ana')
    expect(translate('dash.hi', { name: 'Ana' }, 'en')).toBe('Hi, Ana')
    expect(translate('missing.key', null, 'pt')).toBe('missing.key')
  })

  it('formats dates and times per language', () => {
    expect(formatDate('2026-07-04', 'pt')).toBe('04/07/2026')
    expect(formatDate('2026-07-04', 'en')).toBe('07/04/2026')
    expect(formatTime('14:30', 'pt')).toBe('14:30')
    expect(formatTime('14:30', 'en')).toBe('2:30 PM')
  })
})
