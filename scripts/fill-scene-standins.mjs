#!/usr/bin/env node
/**
 * The PetSoc dump ships no `bg_Vxx` tile folder for 瓦里步行街(4/28)、企鹅镇(6)、夏帕海岸(24)、粉钻雪山(25). The Flash ground
 * layer asks for `bg_Vxx/r_c.jpg`, 404s on the first one and parks "正在加载元素" at 77%, so copy a painted 10x10 grid
 * over the missing folders under the names the loader wants. `resources/pet` is LFS art: this runs at build time, is
 * never committed, and skips (with a warning) while the tiles are still LFS pointers.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dir = (scene) => resolve(root, `resources/pet/petsoc/Data/res/scene/${scene}`)

/** scene missing its grid → the scene whose grid stands in, and the folder name the loader asks for. */
const STANDINS = [
  { scene: 4, folder: 'bg_V16', from: 3 },
  { scene: 24, folder: 'bg_V50', from: 3 },
  { scene: 28, folder: 'bg_V43', from: 3 },
  { scene: 6, folder: 'bg_V69', from: 3 },
  { scene: 25, folder: 'bg_V36', from: 5 },
]

const TILE = /^\d+_\d+\.jpg$/

function isPointer(file) {
  return readFileSync(file).subarray(0, 40).toString('latin1').startsWith('version https://git-lfs')
}

let filled = 0
let skipped = 0
for (const { scene, folder, from } of STANDINS) {
  const src = resolve(dir(from), 'bg_V2')
  if (!existsSync(src)) {
    skipped += 1
    console.log(`[scene ${scene}] ${folder}: skipped, no ${src}`)
    continue
  }
  const tiles = readdirSync(src).filter((name) => TILE.test(name))
  if (tiles.length === 0) {
    skipped += 1
    console.log(`[scene ${scene}] ${folder}: skipped, no tiles in ${src}`)
    continue
  }
  if (isPointer(resolve(src, tiles[0]))) {
    skipped += 1
    console.log(`[scene ${scene}] ${folder}: skipped, ${tiles[0]} is still an LFS pointer (git lfs pull first)`)
    continue
  }
  const dst = resolve(dir(scene), folder)
  mkdirSync(dst, { recursive: true })
  for (const name of tiles) copyFileSync(resolve(src, name), resolve(dst, name))
  filled += tiles.length
  console.log(`[scene ${scene}] ${folder}: ${tiles.length} tiles borrowed from scene ${from}`)
}
console.log(`scene stand-ins: ${filled} tiles copied, ${skipped} scene(s) skipped`)
if (filled === 0) {
  // Failing loudly beats shipping a build where 瓦里步行街 still dies at 77% on a missing tile.
  console.error('scene stand-ins: nothing copied — check that resources/pet is pulled (git lfs pull)')
  process.exit(1)
}
