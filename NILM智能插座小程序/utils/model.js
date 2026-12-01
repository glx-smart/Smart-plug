/**
 * 数据与算法模型（演示用）
 * 真实硬件接入时，只需替换 sample() 与 harmonics() 的数据来源：
 * 由 ESP32 通过 Wi-Fi 上报电压、电流、功率，再进入本文件的计算流程。
 */

const APPLIANCES = [
  { id: 'ac',     name: '空调',   note: '压缩机 · 制冷', w: 1080, conf: 0.96, on: true,  h: [1, 0.28, 0.12, 0.05, 0.04, 0.02, 0.01, 0.01, 0.01, 0, 0, 0, 0, 0, 0] },
  { id: 'kettle', name: '电水壶', note: '加热管 · 烧水', w: 1450, conf: 0.93, on: false, h: [1, 0.05, 0.03, 0.01, 0.01, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'fridge', name: '冰箱',   note: '压缩机 · 保鲜', w: 112,  conf: 0.91, on: true,  h: [1, 0.22, 0.10, 0.04, 0.03, 0.02, 0.01, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'lamp',   name: '台灯',   note: 'LED 驱动',      w: 48,   conf: 0.98, on: true,  h: [1, 0.35, 0.18, 0.07, 0.05, 0.03, 0.02, 0.01, 0.01, 0, 0, 0, 0, 0, 0] },
  { id: 'rice',   name: '电饭煲', note: '加热 · 保温',   w: 680,  conf: 0.89, on: false, h: [1, 0.08, 0.04, 0.02, 0.01, 0.01, 0, 0, 0, 0, 0, 0, 0, 0, 0] }
]

const RAMP = ['#14408F', '#2F63C4', '#5C8BE8', '#95B6F2', '#C7D9FA']
const MAXPTS = 120
const LIMIT = 3000
const RATED = 3500
const STANDBY = 5.6

const state = { relay: true, buzz: true }
const hist = []

function rnd(a, b) {
  return a + Math.random() * (b - a)
}

function noiseOf(a) {
  if (a.id === 'fridge') return 0.09
  if (a.id === 'ac') return 0.03
  return 0.02
}

function sample() {
  const c = APPLIANCES.map(function (a) {
    if (!(state.relay && a.on)) return 0
    const n = noiseOf(a)
    return a.w * rnd(1 - n, 1 + n)
  })
  const total = c.reduce(function (s, x) { return s + x }, 0) + (state.relay ? STANDBY : 0)
  return { c: c, total: total }
}

function init() {
  // 预置一段带负荷投切的历史曲线，保证首屏就能看到阶跃与分解效果
  const plan = [
    { i: 10, id: 'lamp', on: true },
    { i: 25, id: 'fridge', on: true },
    { i: 45, id: 'ac', on: true },
    { i: 70, id: 'kettle', on: true },
    { i: 85, id: 'kettle', on: false },
    { i: 100, id: 'rice', on: true },
    { i: 112, id: 'rice', on: false }
  ]
  hist.length = 0
  const local = APPLIANCES.map(function (a) { return false })
  let p = 0
  for (let i = 0; i < MAXPTS; i++) {
    while (p < plan.length && plan[p].i === i) {
      const idx = APPLIANCES.findIndex(function (a) { return a.id === plan[p].id })
      if (idx >= 0) local[idx] = plan[p].on
      p++
    }
    const c = APPLIANCES.map(function (a, idx) {
      const n = noiseOf(a)
      return local[idx] ? a.w * rnd(1 - n, 1 + n) : 0
    })
    const total = c.reduce(function (s, x) { return s + x }, 0) + STANDBY
    hist.push({ c: c, total: total })
  }
}

function push() {
  hist.push(sample())
  if (hist.length > MAXPTS) hist.shift()
}

function total() {
  return hist.length ? hist[hist.length - 1].total : 0
}

function active() {
  return APPLIANCES.filter(function (a) { return state.relay && a.on })
}

function colorOf(id) {
  const i = APPLIANCES.findIndex(function (a) { return a.id === id })
  return RAMP[i >= 0 ? i : 0]
}

function harmonics() {
  const apps = active()
  const bars = []
  for (let k = 1; k <= 11; k++) {
    let v = 0
    apps.forEach(function (a) {
      v += (a.h[k - 1] || 0) * Math.sqrt(a.w / 1450)
    })
    bars.push(v)
  }
  const base = bars[0] || 1
  let sum = 0
  bars.forEach(function (v, i) { if (i > 0) sum += (v / base) * (v / base) })
  return { bars: bars, thd: apps.length ? Math.sqrt(sum) * 100 : 0 }
}

function waveValue(cyc) {
  const apps = active()
  if (!apps.length) return 0
  let v = 0
  apps.forEach(function (a) {
    const amp = Math.sqrt(a.w / 1450)
    a.h.forEach(function (h, i) {
      if (h) v += amp * h * Math.sin(2 * Math.PI * cyc * (i + 1) + (i % 2 ? 0.5 : 0))
    })
  })
  return v
}

function waveSamples(n, cycles) {
  const arr = []
  for (let i = 0; i <= n; i++) arr.push(waveValue((i / n) * cycles))
  let max = 1
  arr.forEach(function (v) { if (Math.abs(v) > max) max = Math.abs(v) })
  return arr.map(function (v) { return v / max })
}

/* 电网电压波形：基波叠加 3、5 次谐波，幅值基本恒定 */
function voltageSamples(n, cycles) {
  const arr = []
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * cycles
    const v = Math.sin(2 * Math.PI * x) +
      0.032 * Math.sin(2 * Math.PI * 3 * x) +
      0.016 * Math.sin(2 * Math.PI * 5 * x)
    arr.push(v / 1.05)
  }
  return arr
}

function clock() {
  const d = new Date()
  const p = function (n) { return n < 10 ? '0' + n : '' + n }
  return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
}

module.exports = {
  APPLIANCES: APPLIANCES,
  RAMP: RAMP,
  state: state,
  hist: hist,
  MAXPTS: MAXPTS,
  LIMIT: LIMIT,
  RATED: RATED,
  STANDBY: STANDBY,
  rnd: rnd,
  sample: sample,
  init: init,
  push: push,
  total: total,
  active: active,
  colorOf: colorOf,
  harmonics: harmonics,
  waveSamples: waveSamples,
  voltageSamples: voltageSamples,
  clock: clock
}
