const model = require('../../utils/model')
const draw = require('../../utils/draw')

Page({
  data: {
    v: '220.6',
    i: '0.00',
    pf: '0.94',
    temp: '36.4',
    thd: '0.0',
    alert: false
  },

  onReady() {
    this.refresh()
    this.drawAll()
  },

  onShow() {
    this.refresh()
    this.start()
    const self = this
    setTimeout(function () { self.drawAll() }, 120)
  },

  onHide() {
    this.stop()
  },

  onUnload() {
    this.stop()
  },

  start() {
    this.stop()
    const self = this
    this.timer = setInterval(function () {
      model.push()
      self.refresh()
      self.drawPower()
    }, 3000)
  },

  stop() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  },

  refresh() {
    const power = model.total()
    const v = 220.4 + Math.random() * 0.5
    const pf = 0.94
    const temp = 29 + Math.min(22, power / 160) + Math.random() * 0.6
    const hm = model.harmonics()

    this.setData({
      v: v.toFixed(1),
      i: (power / v / pf).toFixed(2),
      pf: pf.toFixed(2),
      temp: temp.toFixed(1),
      thd: hm.thd.toFixed(1),
      alert: model.state.relay && power >= model.LIMIT
    })
  },

  drawAll() {
    this.drawPower()
    this.drawWave()
    this.drawHarm()
  },

  drawPower() {
    const data = model.hist.map(function (x) { return Number(x.total.toFixed(1)) })
    draw.initCanvas(this, 'powerChart').then(function (c) {
      if (!c) return
      draw.lineChart(c, data, { threshold: model.LIMIT })
    }).catch(function () {})
  },

  drawWave() {
    draw.initCanvas(this, 'waveChart').then(function (c) {
      if (!c) return
      draw.waveChart(c, model.voltageSamples(220, 2.4))
    }).catch(function () {})
  },

  drawHarm() {
    const hm = model.harmonics()
    const base = hm.bars[0] || 1
    const rel = hm.bars.map(function (v) { return Math.max(0, Math.round((v / base) * 100)) })
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']
    draw.initCanvas(this, 'harmChart').then(function (c) {
      if (!c) return
      draw.barChart(c, rel, labels, { maxY: 120, color: '#1846C7' })
    }).catch(function () {})
  }
})
