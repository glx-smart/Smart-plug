const model = require('../../utils/model')
const draw = require('../../utils/draw')

const KWH = { ac: 3.05, kettle: 0.95, fridge: 1.55, lamp: 0.32, rice: 1.55 }
const TOTAL = 7.42

Page({
  data: {
    share: []
  },

  onReady() {
    this.buildShare()
    this.drawWeek()
  },

  onShow() {
    this.buildShare()
    const self = this
    setTimeout(function () { self.drawWeek() }, 120)
  },

  buildShare() {
    const share = model.APPLIANCES.map(function (a) {
      const v = KWH[a.id] || 0
      return {
        id: a.id,
        name: a.name,
        color: model.colorOf(a.id),
        kwh: v.toFixed(2),
        pct: Math.round((v / TOTAL) * 100),
        barPct: Number(((v / TOTAL) * 100).toFixed(1))
      }
    })
    this.setData({ share: share })
  },

  drawWeek() {
    const values = [5.9, 6.6, 7.4, 6.1, 8.3, 7.0, 7.42]
    const labels = ['11/25', '11/26', '11/27', '11/28', '11/29', '11/30', '12/01']
    draw.initCanvas(this, 'weekChart').then(function (c) {
      if (!c) return
      draw.barChart(c, values, labels, { maxY: 12, highlight: values.length - 1 })
    }).catch(function () {})
  }
})
