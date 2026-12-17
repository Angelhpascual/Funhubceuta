'use client'

import { useEffect } from 'react'

function removeHtmlLoader() {
  const el = document.getElementById('html-loader')
  if (!el) return
  el.style.opacity = '0'
  el.style.pointerEvents = 'none'
  el.style.transition = 'opacity 0.3s ease'
}

export function useHtmlLoader(pathname: string) {
  useEffect(() => {
    // The home page has its own loading screen, which hides this one. Any other
    // address, including one that doesn't exist, has nothing else to hide it.
    if (pathname !== '/') removeHtmlLoader()
  }, [pathname])
}
