export interface DemoEntry {
  /** Title and body live under `HomePage.demos.<key>` in every messages file. */
  key: string
  /** File name under `public/videos/`. */
  file: string
  /** Second of the video used for the poster and the hover preview. */
  thumbnailTime: number
}

export const DEMOS: DemoEntry[] = [
  { key: 'general', file: 'cdt-demo-home.mp4', thumbnailTime: 2 },
  { key: 'viewers', file: 'cdt-viewers.mp4', thumbnailTime: 2 },
  { key: 'organizational', file: 'cdt-organizational_data.mp4', thumbnailTime: 2 },
  { key: 'open-data', file: 'cdt-open_data.mp4', thumbnailTime: 2 },
  { key: 'openBIM', file: 'cdt-openBIM.mp4', thumbnailTime: 2 },
  { key: 'sensors', file: 'cdt-sensors-demo.mp4', thumbnailTime: 2 },
]
