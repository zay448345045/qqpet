// 开发者模式（debug 分支）：所有开关写进存档的 saveJsonData，不新增存档字段，也就没有迁移逻辑。
// 这里刻意不 import store，避免与 pet/items 之间形成循环依赖。
import type { SavePatch } from '../shared/save'

export type DevKey = 'devMode' | 'godMode' | 'gameGod' | 'noCost' | 'lockFull' | 'maxReward'

/** debug 构建默认打开开发者页；其余开关一律由面板手动控制。 */
const DEFAULTS: Record<DevKey, boolean> = {
  devMode: true,
  godMode: false,
  gameGod: false,
  noCost: false,
  lockFull: false,
  maxReward: false,
}

const json = (): Record<string, string> | undefined => window.__qqpetInitialSave?.saveJsonData

export const devFlag = (k: DevKey): boolean => {
  const raw = json()?.[k]
  if (raw === '1') return true
  if (raw === '0') return false
  return DEFAULTS[k]
}

export const setDevFlag = (k: DevKey, on: boolean): void => {
  const flags = json()
  if (flags) flags[k] = on ? '1' : '0'
  window.qqpet.save({ saveJsonData: { [k]: on ? '1' : '0' } } as unknown as SavePatch)
}

/** 上帝模式：一切消耗免费、属性锁满、战斗与小游戏必胜、奖励翻倍。 */
export const god = (): boolean => devFlag('godMode')
/** 小游戏、岛屿战斗、钓鱼不会输。 */
export const gameGod = (): boolean => god() || devFlag('gameGod')
/** 买东西、看病、养鱼等一切元宝钻石开销直接免单。 */
export const noCost = (): boolean => god() || devFlag('noCost')
/** 饥饿、清洁、心情、健康锁在满值，不再衰减。 */
export const lockFull = (): boolean => god() || devFlag('lockFull')
/** 奖励倍率：小游戏与钓鱼收益放大，方便跑经济相关用例。 */
export const rewardScale = (): number => (god() || devFlag('maxReward') ? 100 : 1)
