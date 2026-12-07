"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import {
  type AppLanguage,
  getDirection,
  isAppLanguage,
  translateText,
} from "@/lib/i18n"

type I18nContextValue = {
  language: AppLanguage
  dir: "ltr" | "rtl"
  setLanguage: (language: AppLanguage) => void
  t: (value: string) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

const IGNORE_SELECTOR =
  "script, style, noscript, code, pre, textarea, [contenteditable='true'], [data-i18n-ignore], [translate='no']"

const TRANSLATABLE_ATTRIBUTES = [
  "placeholder",
  "title",
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-valuetext",
  "alt",
] as const
const ATTRIBUTE_SELECTOR = TRANSLATABLE_ATTRIBUTES.map((attribute) => `[${attribute}]`).join(",")

function isIgnoredElement(element: Element | null): boolean {
  return Boolean(element?.closest(IGNORE_SELECTOR))
}

function useDomTranslator(language: AppLanguage) {
  const languageRef = useRef(language)
  const originalTextRef = useRef(new WeakMap<Text, string>())
  const appliedTextRef = useRef(new WeakMap<Text, string>())
  const originalAttributeRef = useRef(new WeakMap<Element, Record<string, string>>())
  const appliedAttributeRef = useRef(new WeakMap<Element, Record<string, string>>())

  const translateTextNode = useCallback((node: Text) => {
    if (!node.isConnected) return
    const parent = node.parentElement
    if (!parent || isIgnoredElement(parent)) return

    const current = node.nodeValue ?? ""
    if (!current.trim()) return

    const originalText = originalTextRef.current
    const appliedText = appliedTextRef.current
    let original = originalText.get(node)
    const applied = appliedText.get(node)

    if (original === undefined) {
      original = current
      originalText.set(node, original)
    } else if (current !== applied && current !== original) {
      // React (or another script) rendered new source text into this node.
      original = current
      originalText.set(node, original)
    }

    const translated = translateText(original, languageRef.current)
    appliedText.set(node, translated)
    if (current !== translated) node.nodeValue = translated
  }, [])

  const translateElementAttributes = useCallback((element: Element) => {
    if (!element.isConnected || isIgnoredElement(element)) return

    let originals = originalAttributeRef.current.get(element)
    let appliedValues = appliedAttributeRef.current.get(element)
    if (!originals) {
      originals = {}
      originalAttributeRef.current.set(element, originals)
    }
    if (!appliedValues) {
      appliedValues = {}
      appliedAttributeRef.current.set(element, appliedValues)
    }

    for (const attribute of TRANSLATABLE_ATTRIBUTES) {
      const current = element.getAttribute(attribute)
      if (!current || !current.trim()) continue

      let original = originals[attribute]
      if (original === undefined) {
        original = current
      } else if (current !== appliedValues[attribute] && current !== original) {
        original = current
      }
      originals[attribute] = original

      const translated = translateText(original, languageRef.current)
      appliedValues[attribute] = translated
      if (current !== translated) element.setAttribute(attribute, translated)
    }
  }, [])

  const translateSubtree = useCallback(
    (root: Node) => {
      if (!root.isConnected) return

      if (root.nodeType === Node.TEXT_NODE) {
        translateTextNode(root as Text)
        return
      }

      if (root.nodeType !== Node.ELEMENT_NODE) return
      const element = root as Element
      translateElementAttributes(element)

      if (root.childNodes.length) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        let node = walker.nextNode()
        while (node) {
          translateTextNode(node as Text)
          node = walker.nextNode()
        }
      }

      element.querySelectorAll(ATTRIBUTE_SELECTOR).forEach((child) => translateElementAttributes(child))
    },
    [translateElementAttributes, translateTextNode],
  )

  useEffect(() => {
    languageRef.current = language
    const root = document.documentElement
    root.lang = language
    root.dir = getDirection(language)

    // The first pass after hydration translates the server-rendered document.
    translateSubtree(document.body)
    translateSubtree(document.head)
  }, [language, translateSubtree])

  useEffect(() => {
    const pendingText = new Set<Text>()
    const pendingRoots = new Set<Element>()
    const pendingAttributes = new Set<Element>()
    let scheduled = false

    const flush = () => {
      scheduled = false

      pendingAttributeElements()
      pendingTextNodes()
      pendingSubtrees()
    }

    const pendingAttributeElements = () => {
      pendingAttributes.forEach((element) => {
        if (element.isConnected) translateElementAttributes(element)
      })
      pendingAttributes.clear()
    }

    const pendingTextNodes = () => {
      pendingText.forEach((node) => {
        if (node.isConnected) translateTextNode(node)
      })
      pendingText.clear()
    }

    const pendingSubtrees = () => {
      pendingRoots.forEach((element) => {
        if (element.isConnected) translateSubtree(element)
      })
      pendingRoots.clear()
    }

    const schedule = () => {
      if (scheduled) return
      scheduled = true
      // Use a microtask instead of requestAnimationFrame so translations still
      // flush when the tab is backgrounded and rAF is paused.
      queueMicrotask(flush)
    }

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          if (mutation.target.nodeType === Node.TEXT_NODE) {
            pendingText.add(mutation.target as Text)
          }
        } else if (mutation.type === "attributes") {
          pendingAttributes.add(mutation.target as Element)
        } else {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) {
              pendingText.add(node as Text)
            } else if (node.nodeType === Node.ELEMENT_NODE) {
              pendingRoots.add(node as Element)
            }
          })
        }
      }

      if (pendingText.size || pendingRoots.size || pendingAttributes.size) schedule()
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRIBUTES],
    })
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    })

    return () => observer.disconnect()
  }, [translateElementAttributes, translateSubtree, translateTextNode])
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const state = useBankingStore()
  const storedLanguage = state.v3?.preferencesV10?.language
  const languageSelectedByUser = state.v3?.preferencesV10?.languageSelectedByUser === true

  // Default to English. A stored language is only adopted when the user picked
  // it in the UI; device locale and legacy stored values are ignored.
  const [language, setLanguageState] = useState<AppLanguage>("en")

  useEffect(() => {
    if (languageSelectedByUser && isAppLanguage(storedLanguage)) {
      setLanguageState(storedLanguage)
    }
  }, [languageSelectedByUser, storedLanguage])

  const setLanguage = useCallback((nextLanguage: AppLanguage) => {
    setLanguageState(nextLanguage)
    bankingStore.updatePreferencesV10({ language: nextLanguage, languageSelectedByUser: true })
  }, [])

  useDomTranslator(language)

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      dir: getDirection(language),
      setLanguage,
      t: (text: string) => translateText(text, language),
    }),
    [language, setLanguage],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (!context) throw new Error("useI18n must be used inside I18nProvider")
  return context
}
