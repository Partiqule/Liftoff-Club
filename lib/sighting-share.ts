import { FLYOVER_COPY } from '@/lib/flyover'

export type ShareResult = 'shared' | 'saved' | 'cancelled'

export type SharePayload = {
  files: File[]
  title: string
  text: string
}

export type ShareHost = {
  native: boolean
  canShareFiles: (file: File) => boolean
  share: (data: SharePayload) => Promise<void>
  download: (file: File) => void
  nativeShare?: (file: File, title: string, text: string) => Promise<boolean>
}

function isAbort(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && (error as { name?: string }).name === 'AbortError'
}

/**
 * One tap hands the image file to the system share sheet.
 * Inside the iOS web view that sheet is the Web Share API, which reaches
 * Messages, Instagram, Facebook, and X. A blob cannot cross into the
 * Capacitor share plugin without a filesystem plugin, so that plugin is
 * only a second try. Saving into Photos needs a native plugin this app
 * does not add.
 */
export async function shareSightingImage(file: File, host: ShareHost): Promise<ShareResult> {
  const title = FLYOVER_COPY.shareTitle
  const text = FLYOVER_COPY.shareText
  if (host.canShareFiles(file) || host.native) {
    try {
      await host.share({ files: [file], title, text })
      return 'shared'
    } catch (error) {
      if (isAbort(error)) return 'cancelled'
    }
  }
  if (host.native && host.nativeShare) {
    try {
      if (await host.nativeShare(file, title, text)) return 'shared'
    } catch {
      // The native sheet could not take the file.
    }
  }
  host.download(file)
  return 'saved'
}

export function saveImageFile(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name || 'wesawit.png'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function browserCanShareFile(file: File): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false
  if (typeof navigator.canShare !== 'function') return true
  try {
    return navigator.canShare({ files: [file] })
  } catch {
    return false
  }
}

export function browserShareHost(): ShareHost {
  const native = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.())
  return {
    native,
    canShareFiles: browserCanShareFile,
    share: (data) => navigator.share(data),
    download: saveImageFile,
    nativeShare: native
      ? async (file, title, text) => {
          const { Share } = await import('@capacitor/share')
          const allowed = await Share.canShare()
          if (!allowed.value) return false
          const url = URL.createObjectURL(file)
          try {
            await Share.share({ title, text, files: [url], dialogTitle: title })
            return true
          } finally {
            URL.revokeObjectURL(url)
          }
        }
      : undefined,
  }
}

export function sightingFileName(): string {
  return 'wesawit.png'
}
