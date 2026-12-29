import { gameGod } from '../dev'
import { parseGood, type Good } from './data/goods'
import POOLS from './data/pool.json'

/** Chance of an epic (pool 0), heirloom (1) or rare (2) good. */
const WEIGHTS = [0.02, 0.25, 0.75]

function draw(pool: number | null): string {
  // 开发者模式：一切抽取直接落最高价值池
  if (gameGod()) pool = 0
  if (pool === null) {
    let r = Math.random()
    pool = WEIGHTS.findIndex((w) => (r -= w) <= 0)
  }
  const list = POOLS[pool]
  return list[Math.floor(Math.random() * list.length)]
}

/** n random goods from `pool`, or each from a pool picked by WEIGHTS (the original's Pt). */
export function loot(n: number, pool: number | null = null): Good[] {
  return Array.from({ length: n }, () => parseGood(draw(pool)))
}
