// 开发者面板（debug 分支专用）：一键上帝模式、等级直达、物品/学习/旅游全量发放与各类调试开关。
import { APP_VERSION } from '../../shared/version'
import { finishTask } from '../pet/activity'
import { allGoods, TYPE_NAMES, type GoodType } from '../pet/data/goods'
import PROVINCES from '../pet/data/travel.json'
import { addGood } from '../pet/goods'
import { setSubject, subjects } from '../pet/jobs'
import { need } from '../pet/level'
import { frozen, setFrozen, skipTime, speak } from '../pet/pet'
import { busy, info, save, setInfo, syncLevel, update } from '../pet/store'
import { resetTasks } from '../pet/tasks'
import { addSweetHeart, clearPinkDiamond, openPinkDiamond } from '../pet/vip'
import { devFlag, god, setDevFlag, type DevKey } from '../dev'
import { button, div, typeable } from './dom'
import GAMES from '../pet/data/games.json'
import { playDiudiule } from './diudiule'
import { playSmallGame, SMALL_GAMES } from './smallgame'
import { select } from './setup-sections'

const h3 = (t: string): HTMLElement => div('sh3', t)
const note = (t: string): HTMLElement => div('snote', t)
const row = (...c: (Node | string)[]): HTMLElement => div('srow', ...c)
const field = (t: string, ...c: (Node | string)[]): HTMLElement => div('sfield', div('k', t), ...c)

const say = (s: string): void => speak({ s, now: true }, 'appear')

const btn = (text: string, run: () => void, disabled = false, cls = ''): HTMLElement =>
  button(`sbtn focusPress ${cls}${disabled ? ' off' : ''}`, () => {
    if (!disabled) run()
  }, text)

const toggle = (text: string, on: boolean, set: () => void, title = ''): HTMLElement => {
  const el = button('scheck focusPress', () => set(), div(on ? 'cb on' : 'cb'), div('t', text))
  el.title = title
  return el
}

const numInput = (value: number, set: (n: number) => void, cls = ''): HTMLInputElement => {
  const input = typeable(Object.assign(document.createElement('input'), {
    className: `sinput ${cls}`,
    value: String(Math.round(value)),
    inputMode: 'numeric',
  }))
  input.addEventListener('change', () => {
    const n = Number(input.value)
    if (Number.isFinite(n)) set(n)
  })
  return input
}

/** 上帝模式的满配参数：等级 200（成年段，属性上限 8000），三围直接给 999999。 */
const GOD_LEVEL = 200
const GOD_STAT = 999999
const GOD_YB = 999999999
const GOD_DIAMOND = 999999
const ALL_TYPES = Object.keys(TYPE_NAMES) as GoodType[]

/** 把所有数值、物品、学科、省份、特权一次拉满。 */
function applyGod(): void {
  update('settings', { difficulty: 'easy', undying: true, chatCheat: true })
  setInfo('growth', need(GOD_LEVEL - 1) + 1)
  syncLevel()
  const c = save.petComputedlInfo
  setInfo('health', 5)
  setInfo('hunger', c.hungerMax)
  setInfo('clean', c.cleanMax)
  setInfo('mood', c.moodMax)
  setInfo('yb', GOD_YB)
  setInfo('diamond', GOD_DIAMOND)
  setInfo('intel', GOD_STAT)
  setInfo('charm', GOD_STAT)
  setInfo('strong', GOD_STAT)
  for (const s of subjects()) setSubject(s.key, 168)
  for (const t of ALL_TYPES) for (const g of allGoods(t)) addGood(t, g.id, 999)
  update('gameSaveDatas', {
    travel_china: PROVINCES.map((p) => save.gameSaveDatas.travel_china.find((t) => t.name === p.name) ?? { name: p.name, value: 1 }),
  })
  openPinkDiamond(365)
  addSweetHeart(365)
  setFrozen(true)
  for (const k of ['godMode', 'gameGod', 'noCost', 'lockFull', 'maxReward'] as DevKey[]) setDevFlag(k, true)
}

let levelInput = GOD_LEVEL
let hours = 1
let statInput = GOD_STAT

export function devSection(redraw: () => void): HTMLElement[] {
  const c = save.petComputedlInfo
  const out: HTMLElement[] = [
    note('调试面板：改动即时写入存档。上帝模式 = 下列开关全开 + 全部数值拉满。'),
    row(toggle('开发者模式（显示本页）', devFlag('devMode'), () => {
      setDevFlag('devMode', !devFlag('devMode'))
      say(devFlag('devMode') ? '[host]，开发者模式已开启~' : '[host]，开发者模式已关闭~')
      redraw()
    })),
  ]

  out.push(
    h3('上帝模式'),
    row(
      btn('一键上帝模式（全部拉满）', () => {
        applyGod()
        say('[host]，上帝模式已开启，一切全满啦！')
        redraw()
      }, false, 'gold'),
      btn('关闭上帝模式', () => {
        setDevFlag('godMode', false)
        setFrozen(false)
        say('[host]，上帝模式已关闭~')
        redraw()
      }, !god()),
    ),
    note(`当前状态：${god() ? '上帝模式开启中' : '未开启'} · 等级 Lv${c.level} · 元宝 ${info.yb} · 钻石 ${info.diamond}`),
  )

  out.push(
    h3('调试开关'),
    row(
      toggle('全模块无敌（小游戏/岛屿/钓鱼必胜、疲劳清零、运气拉满、任务计满、抽奖必出、农场满产、考试直通）', devFlag('gameGod'), () => {
        setDevFlag('gameGod', !devFlag('gameGod'))
        redraw()
      }),
      toggle('消费免费（购买、看病、养鱼苗不扣元宝钻石）', devFlag('noCost'), () => {
        setDevFlag('noCost', !devFlag('noCost'))
        redraw()
      }),
    ),
    row(
      toggle('属性锁满（饥饿、清洁、心情、健康不再衰减）', devFlag('lockFull'), () => {
        setDevFlag('lockFull', !devFlag('lockFull'))
        redraw()
      }),
      toggle('奖励 ×100（小游戏、钓鱼收益放大）', devFlag('maxReward'), () => {
        setDevFlag('maxReward', !devFlag('maxReward'))
        redraw()
      }),
    ),
    row(
      toggle('冻结状态', frozen(), () => {
        setFrozen(!frozen())
        redraw()
      }),
      toggle('不会死亡', save.settings.undying, () => {
        update('settings', { undying: !save.settings.undying })
        redraw()
      }),
      toggle('聊天框金手指', save.settings.chatCheat, () => {
        update('settings', { chatCheat: !save.settings.chatCheat })
        redraw()
      }, '在聊天里输入「元宝+100000」等口令生效'),
    ),
  )

  out.push(
    h3('等级与属性'),
    field(`等级（当前 Lv${c.level}，成长 ${Math.floor(info.growth)}，上限 ${GOD_LEVEL}）`),
    div(
      'sadd',
      numInput(levelInput, (n) => (levelInput = Math.max(1, Math.min(999, Math.round(n)))), 'grow'),
      btn('设置等级', () => {
        setInfo('growth', need(levelInput - 1) + 1)
        syncLevel()
        say(`[host]，等级调整为 Lv${save.petComputedlInfo.level}！`)
        redraw()
      }),
      btn('满级', () => {
        setInfo('growth', need(GOD_LEVEL - 1) + 1)
        syncLevel()
        say(`[host]，已经满级 Lv${save.petComputedlInfo.level}！`)
        redraw()
      }),
    ),
    field('三围（智力 / 魅力 / 武力）'),
    div(
      'sadd',
      numInput(statInput, (n) => (statInput = Math.max(0, Math.round(n))), 'grow'),
      btn('设置三围', () => {
        setInfo('intel', statInput)
        setInfo('charm', statInput)
        setInfo('strong', statInput)
        say(`[host]，三围都是 ${statInput} 啦！`)
        redraw()
      }),
      btn('三围拉满', () => {
        setInfo('intel', GOD_STAT)
        setInfo('charm', GOD_STAT)
        setInfo('strong', GOD_STAT)
        redraw()
      }),
    ),
    row(
      btn('状态全满', () => {
        setInfo('hunger', c.hungerMax)
        setInfo('clean', c.cleanMax)
        setInfo('mood', c.moodMax)
        if (info.health > 0) setInfo('health', 5)
        redraw()
      }),
      btn('回满健康', () => {
        setInfo('health', 5)
        redraw()
      }),
    ),
  )

  out.push(
    h3('货币与特权'),
    row(
      btn('元宝拉满', () => {
        setInfo('yb', GOD_YB)
        say(`[host]，元宝 ${info.yb}！`)
        redraw()
      }),
      btn('钻石拉满', () => {
        setInfo('diamond', GOD_DIAMOND)
        say(`[host]，钻石 ${info.diamond} 颗！`)
        redraw()
      }),
      btn('粉钻 +365 天', () => {
        openPinkDiamond(365)
        say('[host]，粉钻加了一年！')
        redraw()
      }),
      btn('清除粉钻', () => {
        clearPinkDiamond()
        redraw()
      }, !info.pinkDiamond),
    ),
    row(
      btn('贴心宝贝 +365 天', () => {
        addSweetHeart(365)
        say('[host]，贴心宝贝加了一年！')
        redraw()
      }),
      btn('清空贴心宝贝', () => {
        setInfo('sweetHeartOverTime', 0)
        setInfo('sweetHeart', false)
        redraw()
      }, !info.sweetHeart),
    ),
  )

  out.push(
    h3('物品 / 学习 / 旅游'),
    row(
      btn('全部物品 ×999', () => {
        for (const t of ALL_TYPES) for (const g of allGoods(t)) addGood(t, g.id, 999)
        say('[host]，所有物品都塞满了！')
        redraw()
      }),
      btn('全部物品解锁（各 1 个）', () => {
        for (const t of ALL_TYPES) for (const g of allGoods(t)) addGood(t, g.id, 1)
        say('[host]，图鉴全解锁！')
        redraw()
      }),
    ),
    row(
      btn('全学科毕业', () => {
        for (const s of subjects()) setSubject(s.key, 168)
        say('[host]，所有课程都学完啦！')
        redraw()
      }),
      btn(`点亮全部 ${PROVINCES.length} 个省份`, () => {
        update('gameSaveDatas', {
          travel_china: PROVINCES.map((p) => save.gameSaveDatas.travel_china.find((t) => t.name === p.name) ?? { name: p.name, value: 1 }),
        })
        say('[host]，全国都去过啦！')
        redraw()
      }),
    ),
    field('调试道具发放（当前库存每条最多 999）'),
    row(
      btn('发放全部消耗品 ×99', () => {
        for (const t of ALL_TYPES) for (const g of allGoods(t)) addGood(t, g.id, 99)
        redraw()
      }),
    ),
  )

  out.push(
    h3('时间与进程'),
    div(
      'sadd',
      numInput(hours, (n) => (hours = Math.max(1, Math.min(48, Math.round(n)))), 'num'),
      btn('快进（小时）', () => {
        skipTime(hours * 60)
        say(`[host]，时间过去了${hours}小时~`)
        redraw()
      }),
    ),
    row(
      btn('快进 1 小时', () => {
        skipTime(60)
        redraw()
      }),
      btn('快进 24 小时', () => {
        skipTime(24 * 60)
        redraw()
      }),
      btn('当前活动立即完成', () => {
        if (!finishTask()) say('[host]，我现在没有在做事哦~')
        redraw()
      }, !busy()),
      btn('重置今日任务进度', () => {
        resetTasks()
        say('[host]，任务进度已重置~')
        redraw()
      }),
    ),
  )

  out.push(
    h3('Flash 小游戏'),
    note('以下为全部 Flash 小游戏：「全模块无敌」开启后，内置 6 个小游戏心情条恒满、结算奖励满额，且窗口内出现「通关」按钮可一键满分结算；丢丢乐奖励同步放大；游戏库 101 个 Flash 游戏享受奖励×100 与每日 60 分钟上限解除。SWF 自身的操作失败画面属于 Flash 内部逻辑，宿主不做字节码改写，请用「通关」按钮直接结算。'),
    row(...SMALL_GAMES.map((g) => btn(g.name, () => {
      playSmallGame(g)
      say(`[host]，开始${g.name}啦~`)
    }))),
    note('内置小游戏：猜动作 / 吹泡泡 / 跳绳 / 捉老鼠 / 颠球 / 下一百层（点上方按钮直接进入）'),
    row(
      btn('丢丢乐', () => {
        playDiudiule()
        say('[host]，开始丢丢乐啦~')
      }),
      btn('随机开一局', () => {
        const all = GAMES.flatMap((c) => c.games.map((n) => `${c.dir}/${n}.swf`))
        const pick = all[Math.floor(Math.random() * all.length)]
        window.qqpet.openGame(pick)
        say(`[host]，打开了 ${pick.replace(/^.*\//, '').replace(/\.swf$/, '')}~`)
      }),
    ),
    row(select(
      [
        ['', '选择游戏库 Flash 游戏…'],
        ...GAMES.flatMap((c) => c.games.map((n) => [`${c.dir}/${n}.swf`, `${c.name} / ${n}`] as [string, string])),
      ] as [string, string][],
      '',
      (v: string) => {
        if (!v) return
        window.qqpet.openGame(v)
        say(`[host]，打开了 ${v.replace(/^.*\//, '').replace(/\.swf$/, '')}~`)
      },
      'gold',
    )),
    note(`游戏库共 ${GAMES.reduce((n, c) => n + c.games.length, 0)} 个 Flash 游戏，覆盖 ${GAMES.map((c) => c.name).join('、')}。`),
  )

  out.push(
    h3('存档与诊断'),
    row(
      btn('导出当前存档', () => {
        void window.qqpet.exportSave()
      }),
      btn('立即落盘', () => {
        void window.__qqpetFlush?.()
        say('[host]，存档已写入~')
        redraw()
      }),
    ),
    note(`版本 ${APP_VERSION} · 平台 ${window.qqpet.deviceKind ?? 'unknown'} · 存档 ${Object.keys(save.selfGoodDatas).length} 类物品 · 设置 ${Object.keys(save.settings).length} 项 · 上帝模式 ${god() ? '开' : '关'}`),
  )

  return out
}
