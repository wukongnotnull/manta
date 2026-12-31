import { useCallback, useEffect, useRef } from 'react'

const MAX_CACHED_IMAGES = 64

export function useExtensionImages(
  sessionToken: string | null
): (path: string) => Promise<string | null> {
  const cache = useRef(new Map<string, Promise<string | null>>())
  useEffect(() => {
    const entries = cache.current
    return () => {
      for (const pending of entries.values()) {
        void pending.then((url) => url && URL.revokeObjectURL(url))
      }
      entries.clear()
    }
  }, [sessionToken])
  return useCallback(
    (path: string) => {
      const known = cache.current.get(path)
      if (known) {
        return known
      }
      const read = window.api?.plugins?.panelImage
      if (!sessionToken || !read || cache.current.size >= MAX_CACHED_IMAGES) {
        return Promise.resolve(null)
      }
      const pending = read({ sessionToken, path })
        .then((image) =>
          image
            ? URL.createObjectURL(
                new Blob([new Uint8Array(image.bytes)], { type: image.contentType })
              )
            : null
        )
        .catch(() => null)
      cache.current.set(path, pending)
      return pending
    },
    [sessionToken]
  )
}
