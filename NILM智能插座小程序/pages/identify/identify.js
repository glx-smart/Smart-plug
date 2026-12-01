const model = require('../../utils/model')
const draw = require('../../utils/draw')

const WINDOW = 60

Page({
  data: {
    list: []
  },

  onReady() {
    this.refresh()
    this.drawComp()
  },

  onShow() {
    this.refresh()
    this.start()
    const self = this
    setTimeout(function () { self.drawComp() }, 120)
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
      self.drawComp()
    }, 1000)
  },

  stop() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  },

  refresh() {
    const list = model.APPLIANCES.map(function (a) {
      return {
        id: a.id,
        name: a.name,
        note: a.note,
        w: a.w,
        on: a.on && model.state.relay,
        conf: Math.round(a.conf * 100),
        color: model.colorOf(a.id)
      }
    })
    this.setData({ list: list })
  },

  drawComp() {
    const recent = model.hist.slice(-WINDOW)
    const series = model.APPLIANCES.map(function (a, idx) {
      return recent.map(function (x) { return Number(x.c[idx].toFixed(1)) })
    })
    draw.initCanvas(this, 'compChart').then(function (c) {
      if (!c) return
      draw.stackedChart(c, series, model.RAMP, { leftLabel: '-1 分' })
    }).catch(function () {})
  },

  onSwitch(e) {
    const id = e.currentTarget.dataset.id
    if (!model.state.relay) {
      this.refresh()
      wx.showToast({ title: '输出回路已断开，请先在概览页闭合继电器', icon: 'none' })
      return
    }
    const app = model.APPLIANCES.find(function (a) { return a.id === id })
    if (!app) return
    app.on = e.detail.value
    model.push()
    this.refresh()
    this.drawComp()
    wx.showToast({ title: app.name + (app.on ? ' 已接入' : ' 已断开'), icon: 'none' })
  }
})
