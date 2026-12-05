const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** A video shipped with the site under public/videos, e.g. `plugins/cdt-ps-flooding.mp4`. */
export function videoSrc(relativePath: string): string {
  return `${BASE}/videos/${relativePath.split('/').map(encodeURIComponent).join('/')}`
}

const baseName = (videoFile: string) => encodeURIComponent(videoFile.replace(/\.[^.]+$/, ''))

/** Still frame shipped with the site, so a visitor downloads no video until they press play. */
export function videoPosterSrc(videoFile: string): string {
  return `${BASE}/images/video-posters/${baseName(videoFile)}.jpg`
}

/** Short, small, silent loop shipped with the site: autoplay and hover previews cost no storage egress. */
export function videoTeaserSrc(videoFile: string): string {
  return `${BASE}/videos/teasers/${baseName(videoFile)}.mp4`
}
