import { describe, expect, it } from 'vitest'
import { translateDefault } from './messages'
import { uiMessages } from './ui-messages'

describe('APForm built-in messages', () => {
  it('keeps interpolation arguments consistent across languages', () => {
    const placeholders = (text: string) => [...text.matchAll(/\{([^}]+)\}/g)].map((item) => item[1]).sort()
    for (const [key, entries] of Object.entries(uiMessages)) {
      const [simplified, traditional, english] = entries
      expect(traditional, key).not.toBe('')
      expect(english, key).not.toBe('')
      expect(placeholders(traditional), key).toEqual(placeholders(simplified))
      expect(placeholders(english), key).toEqual(placeholders(simplified))
    }
  })

  it('formats numbers and missing values without throwing', () => {
    expect(translateDefault('ui.schemaCount', { n: 0 }, 2)).toBe('0 schemas selected as context')
    expect(translateDefault('ui.editableArtifact', { name: '' }, 1)).toBe('可編輯  內容')
    expect(translateDefault('search.enter', { label: 'Name' }, 2)).toBe('Enter Name')
    expect(translateDefault('search.enter')).toBe('请输入{label}')
  })
})
