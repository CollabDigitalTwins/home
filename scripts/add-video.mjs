#!/usr/bin/env node
// Adds a homepage or plugin demo from one spec file; usage and spec format are in the README's Videos section.

import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LANGS = ['En', 'Fr', 'Es']
const PATHS = {
  compress: join(ROOT, 'scripts/compress-videos.sh'),
  plugins: join(ROOT, 'src/data/plugins.ts'),
  demos: join(ROOT, 'src/data/demos.ts'),
  messages: (lang) => join(ROOT, `src/i18n/messages/${lang.toLowerCase()}.json`),
  videos: join(ROOT, 'public/videos'),
  posters: join(ROOT, 'public/images/video-posters'),
  teasers: join(ROOT, 'public/videos/teasers'),
}

const FFMPEG = process.env.FFMPEG || 'ffmpeg'
const FFPROBE = process.env.FFPROBE || 'ffprobe'
const GIT_BASH = 'C:\\Program Files\\Git\\bin\\bash.exe'
// On Windows a bare `bash` can resolve to the WSL launcher, which cannot see these paths.
const BASH = process.env.BASH_BIN || (process.platform === 'win32' && existsSync(GIT_BASH) ? GIT_BASH : 'bash')

class SpecError extends Error {}

const fail = (message) => { throw new SpecError(message) }
const posix = (p) => p.replace(/\\/g, '/')
const tsString = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

function readSpec(specPath) {
  if (!specPath) fail('usage: npm run add-video -- <spec.json> [--dry-run]')
  const absolute = resolve(specPath)
  if (!existsSync(absolute)) fail(`spec not found: ${absolute}`)
  const spec = JSON.parse(readFileSync(absolute, 'utf8'))
  spec.video = resolve(dirname(absolute), spec.video ?? '')
  return spec
}

function checkLocalized(spec, field, problems) {
  for (const lang of LANGS) {
    const text = spec[field]?.[lang]
    if (typeof text !== 'string' || !text.trim()) problems.push(`"${field}.${lang}" is missing`)
  }
}

function probeDuration(video) {
  const run = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], { encoding: 'utf8' })
  if (run.error) fail(`ffprobe not found (${FFPROBE}). Install ffmpeg (winget install Gyan.FFmpeg) or set FFPROBE.`)
  const seconds = Number(run.stdout.trim())
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null
}

function pluginCategories(source) {
  return [...(source.match(/PLUGIN_CATEGORIES = \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1])
}

function checkPlugin(spec, id, problems) {
  const source = readFileSync(PATHS.plugins, 'utf8')
  if (source.includes(`slug: ${tsString(id)}`)) problems.push(`a plugin with slug "${id}" already exists`)
  const categories = pluginCategories(source)
  if (!categories.includes(spec.category)) problems.push(`"category" must be one of: ${categories.join(', ')}`)
  for (const field of ['name', 'shortName', 'description']) checkLocalized(spec, field, problems)
  if (spec.sourcePath !== undefined && typeof spec.sourcePath !== 'string') problems.push('"sourcePath" must be a string')
}

function checkDemo(spec, id, problems) {
  if (readFileSync(PATHS.demos, 'utf8').includes(`key: ${tsString(id)}`)) problems.push(`a demo with key "${id}" already exists`)
  for (const field of ['title', 'body']) checkLocalized(spec, field, problems)
}

/** Collects every problem before failing, so one run tells the author everything to fix in the spec. */
function validate(spec) {
  if (!['demo', 'plugin'].includes(spec.type)) fail('"type" must be "demo" or "plugin"')
  const problems = []
  const idField = spec.type === 'plugin' ? 'slug' : 'key'
  const id = spec[idField]
  if (typeof id !== 'string' || !/^[a-zA-Z0-9-]+$/.test(id)) problems.push(`"${idField}" must be letters, digits and dashes`)

  const file = spec.fileName ?? (spec.type === 'plugin' ? `cdt-ps-${id}.mp4` : `cdt-${id}.mp4`)
  const outDir = spec.type === 'plugin' ? join(PATHS.videos, 'plugins') : PATHS.videos
  if (!file.endsWith('.mp4') || file.includes('/')) problems.push('"fileName" must be a plain .mp4 name')
  else if (existsSync(join(outDir, file))) problems.push(`public/videos already has ${file}; pick another "${idField}" or "fileName"`)

  const thumbnailTime = spec.thumbnailTime ?? 2
  const trimEnd = spec.trimEnd
  let duration = null
  if (!existsSync(spec.video)) problems.push(`video not found: ${spec.video}`)
  else if ((duration = probeDuration(spec.video)) === null) problems.push(`ffprobe could not read ${spec.video}`)
  else {
    if (trimEnd !== undefined && (typeof trimEnd !== 'number' || trimEnd <= 0 || trimEnd > duration)) {
      problems.push(`"trimEnd" must be a number of seconds up to the video length (${duration.toFixed(1)}s)`)
    } else if (trimEnd !== undefined) duration = trimEnd
    if (typeof thumbnailTime !== 'number' || thumbnailTime < 0 || thumbnailTime >= duration) {
      problems.push(`"thumbnailTime" must be a number of seconds below the video length (${duration.toFixed(1)}s)`)
    }
  }

  if (spec.type === 'plugin') checkPlugin(spec, id, problems)
  else checkDemo(spec, id, problems)

  if (problems.length > 0) fail(`the spec has ${problems.length} problem(s):\n  - ${problems.join('\n  - ')}`)
  return { id, file, outDir, thumbnailTime, duration, trimEnd }
}

function stageSource(video, trimEnd, dest) {
  if (trimEnd === undefined) return copyFileSync(video, dest)
  const run = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', video, '-t', String(trimEnd), '-map', '0', '-c', 'copy', dest], { stdio: 'inherit' })
  if (run.error || run.status !== 0) fail(`could not trim ${video} to ${trimEnd}s`)
}

function compress(spec, plan) {
  const work = mkdtempSync(join(tmpdir(), 'cdt-add-video-'))
  try {
    const inDir = join(work, 'in')
    mkdirSync(inDir)
    stageSource(spec.video, plan.trimEnd, join(inDir, plan.file))
    const times = join(work, 'times.txt')
    writeFileSync(times, `${plan.file} ${plan.thumbnailTime}\n`)

    const args = [PATHS.compress, inDir, plan.outDir, PATHS.posters, PATHS.teasers, times].map(posix)
    const run = spawnSync(BASH, args, { stdio: 'inherit', env: { ...process.env, FFMPEG: posix(FFMPEG), FFPROBE: posix(FFPROBE) } })
    if (run.error) fail(`could not start bash (${BASH}): ${run.error.message}. Set BASH_BIN to Git Bash.`)
    if (run.status !== 0) fail('compression failed; nothing was registered')
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

function insertBeforeArrayEnd(source, arrayStart, entry, path) {
  const start = source.indexOf(arrayStart)
  const end = source.indexOf('\n]', start)
  if (start < 0 || end < 0) fail(`could not find ${arrayStart} in ${path}`)
  return `${source.slice(0, end)}\n${entry}${source.slice(end)}`
}

function localizedLiteral(value, multiline) {
  if (!multiline) return `{ ${LANGS.map((l) => `${l}: ${tsString(value[l])}`).join(', ')} }`
  return `{\n${LANGS.map((l) => `      ${l}: ${tsString(value[l])},`).join('\n')}\n    }`
}

function registerPlugin(spec, plan) {
  const lines = [
    '  {',
    `    slug: ${tsString(plan.id)},`,
    `    shortName: ${localizedLiteral(spec.shortName, false)},`,
    `    name: ${localizedLiteral(spec.name, false)},`,
    `    description: ${localizedLiteral(spec.description, true)},`,
    `    video: ${tsString(plan.file)},`,
    `    thumbnailTime: ${plan.thumbnailTime},`,
    `    category: ${tsString(spec.category)},`,
    ...(spec.sourcePath ? [`    sourcePath: ${tsString(spec.sourcePath)},`] : []),
    '  },',
  ]
  const source = readFileSync(PATHS.plugins, 'utf8')
  writeFileSync(PATHS.plugins, insertBeforeArrayEnd(source, 'export const PLUGINS: PluginEntry[] = [', lines.join('\n'), PATHS.plugins))
}

function registerDemo(spec, plan) {
  const entry = `  { key: ${tsString(plan.id)}, file: ${tsString(plan.file)}, thumbnailTime: ${plan.thumbnailTime} },`
  const source = readFileSync(PATHS.demos, 'utf8')
  writeFileSync(PATHS.demos, insertBeforeArrayEnd(source, 'export const DEMOS: DemoEntry[] = [', entry, PATHS.demos))

  for (const lang of LANGS) {
    const path = PATHS.messages(lang)
    const raw = readFileSync(path, 'utf8')
    const messages = JSON.parse(raw)
    const demos = messages.HomePage.demos
    const text = { title: spec.title[lang], body: spec.body[lang] }
    // pluginsLink is the section's trailing link label, so new demos go just before it.
    messages.HomePage.demos = Object.fromEntries(
      Object.entries(demos).flatMap(([k, v]) => (k === 'pluginsLink' ? [[plan.id, text], [k, v]] : [[k, v]])),
    )
    if (!(plan.id in messages.HomePage.demos)) messages.HomePage.demos[plan.id] = text
    writeFileSync(path, JSON.stringify(messages, null, 2) + (raw.endsWith('\n') ? '\n' : ''))
  }
}

function main() {
  const [specPath, ...flags] = process.argv.slice(2)
  const dryRun = flags.includes('--dry-run')
  const spec = readSpec(specPath)
  const plan = validate(spec)

  console.log(`${spec.type} "${plan.id}": ${spec.video}`)
  console.log(`  -> ${posix(join(plan.outDir, plan.file)).replace(posix(ROOT) + '/', '')} (${plan.duration.toFixed(1)}s${plan.trimEnd === undefined ? '' : ', trimmed'}, poster at ${plan.thumbnailTime}s)`)
  if (dryRun) {
    console.log('Dry run: spec is valid, nothing was written.')
    return
  }

  compress(spec, plan)
  if (spec.type === 'plugin') registerPlugin(spec, plan)
  else registerDemo(spec, plan)

  console.log(`\nAdded ${spec.type} "${plan.id}". Next: npm run dev to check it, then commit public/ and src/.`)
}

try {
  main()
} catch (error) {
  console.error(error instanceof SpecError ? `add-video: ${error.message}` : error)
  process.exit(1)
}
