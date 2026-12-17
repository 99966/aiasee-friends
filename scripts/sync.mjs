import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'

/**
 * 把公开仓库 friends/ 目录下的友链文件，同步进本站私有仓库的本地集中文件。
 * 用法：node scripts/sync.mjs <friends目录> <目标friends.yaml>
 * 数据源是 friends/ 目录：文件增删改都以此为准；id/order 是本站本地字段，
 * 已收录条目沿用原值，新条目自动分配。
 */

const [friendsDirArg = 'friends/friends', targetArg = 'src/content/friends/friends.yaml'] = process.argv.slice(2)
const friendsDir = resolve(process.cwd(), friendsDirArg)
const targetPath = resolve(process.cwd(), targetArg)

const FILE_HEADER = [
  '# 友链数据：本站唯一的本地集中文件，构建期只读本文件、不联网。',
  '# 展示字段由公开仓库 99966/aiasee-friends 的 GitHub Action 在 PR 合并后同步写入；',
  '# id / order 是本站本地字段，不由远程覆盖，可手动调整。',
  '# order 与数组顺序共同决定页面展示次序。',
  '',
].join('\n')

const REQUIRED = ['title', 'description', 'link', 'avatar']

function textOf(item, field, label) {
  const value = item?.[field]
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${label} 缺少 ${field}（或不是非空字符串）`)
  }
  return value.trim()
}

function displayOf(item, label) {
  const display = {}
  for (const field of REQUIRED) display[field] = textOf(item, field, label)
  return display
}

function localEntryOf(item, label) {
  const entry = { ...displayOf(item, label), id: textOf(item, 'id', label), order: Number(item?.order) }
  if (!Number.isFinite(entry.order)) throw new Error(`${label} 的 order 不是数字`)
  return entry
}

/** 跨仓库匹配键：忽略协议、www、尾斜杠与大小写差异 */
function linkKey(link) {
  try {
    const url = new URL(link)
    return `${url.hostname.replace(/^www\./, '')}${url.pathname.replace(/\/$/, '')}`.toLowerCase()
  } catch {
    return link.trim().replace(/\/+$/, '').toLowerCase()
  }
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function makeId(title, link, used) {
  let host = ''
  try {
    host = new URL(link).hostname.replace(/^www\./, '')
  } catch {
    // 不影响兜底
  }
  const base = slugify(title) || slugify(host.split('.')[0] || '') || 'friend'
  let id = base
  let suffix = 2
  while (used.has(id)) id = `${base}-${suffix++}`
  used.add(id)
  return id
}

function mergeWithLocalFields(remote, local) {
  const known = new Map()
  const usedIds = new Set()
  let maxOrder = 0
  for (const entry of local) {
    known.set(linkKey(entry.link), { id: entry.id, order: entry.order })
    usedIds.add(entry.id)
    maxOrder = Math.max(maxOrder, entry.order)
  }
  return remote
    .map((display) => {
      const existing = known.get(linkKey(display.link))
      if (existing) return { id: existing.id, order: existing.order, ...display }
      return { id: makeId(display.title, display.link, usedIds), order: ++maxOrder, ...display }
    })
    .sort((a, b) => a.order - b.order)
}

async function main() {
  // 文件名排序，保证新条目的 id/order 分配在不同机器上完全一致
  const names = (await readdir(friendsDir)).filter((name) => /\.(ya?ml)$/i.test(name)).sort()
  if (names.length === 0) throw new Error(`friends 目录没有 YAML 文件：${friendsDir}，中止同步以防清空数据`)

  const remote = []
  for (const name of names) {
    // 任何格式错误都直接失败，让坏 PR 暴露出来，而不是静默丢友链
    const item = parseYaml(await readFile(join(friendsDir, name), 'utf8'))
    remote.push(displayOf(item, name))
  }

  let local = []
  try {
    const raw = parseYaml(await readFile(targetPath, 'utf8'))
    if (Array.isArray(raw)) local = raw.map((item, i) => localEntryOf(item, `本地第 ${i + 1} 条`))
  } catch (err) {
    if (err?.code !== 'ENOENT') throw err
    // 目标文件不存在（首次同步），按空处理
  }

  const merged = mergeWithLocalFields(remote, local)
  await mkdir(dirname(targetPath), { recursive: true })
  await writeFile(targetPath, FILE_HEADER + stringifyYaml(merged, { lineWidth: 0 }), 'utf8')
  console.log(
    `已同步 ${merged.length} 条友链（远程 ${remote.length} 个文件，本地原有 ${local.length} 条）→ ${targetPath}`,
  )
}

main().catch((err) => {
  console.error(`同步失败：${err.message}`)
  process.exit(1)
})
