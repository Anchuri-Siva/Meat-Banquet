export function optimizeImage(url, width = 400) {
  if (!url || !url.includes('/upload/')) return url
  // account for device pixel ratio so retina screens don't upscale a blurry 1x image
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1
  const targetWidth = Math.round(width * dpr)
  return url.replace('/upload/', `/upload/w_${targetWidth},q_auto:good,f_auto,c_fill/`)
}