const model = require('../../utils/model')
const draw = require('../../utils/draw')

Page({
  data: {
    power: '0',
    stateText: '',
    updated: '',
    relay: true,
    buzz: true,
    alert: false,
    alertText: '',
    kwh: '7.42',
    fee: '4.08',
    temp: '36.4',
    conf: '0',
    running: [],
    relaySub: '已闭合，正常供电'
  },

  onLoad() {
    model.init()
  },

  onReady() {
    this.drawHero()
  },

  onShow() {
    this.refresh()
    this.start()
  },

  onHide() {
    this.stop()
  },

  onUnload() {
    this.stop()
  },

  start() {
    this.stop()
    this.timer = setInterval(() => {
      model.push()
      this.refresh()
      this.drawHero()
    }, 3000)
  },

  stop() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  },

  refresh() {
    const n = model.active().length
    const power = Math.round(model.total())
    const running = model.active().map(function (a) {
      return {
        id: a.id,
        name: a.name,
        note: a.note,
        w: Math.round(a.w * model.rnd(0.99, 1.01)),
        color: model.colorOf(a.id)
      }
    })
    let conf = 0
    if (n) {
      let sum = 0
      running.forEach(function (r) {
        const a = model.APPLIANCES.find(function (x) { return x.id === r.id })
        if (a) sum += a.conf
      })
      conf = Math.round((sum / n) * 100)
    }
    const temp = (29 + Math.min(22, power / 160) + Math.random() * 0.6).toFixed(1)

    this.setData({
      power: power.toLocaleString(),
      running: running,
      stateText: model.state.relay ? (n ? n + ' 台设备运行' : '无负载，处于待机') : '继电器已断开',
      updated: model.clock(),
      conf: String(conf),
      temp: temp,
      alert: model.state.relay && power >= model.LIMIT,
      alertText: '当前总功率 ' + power.toLocaleString() + ' W，已超过 ' + model.LIMIT + ' W 预警线，额定上限 ' + model.RATED + ' W。'
    })
  },

  drawHero() {
    draw.initCanvas(this, 'heroWave').then(function (c) {
      if (!c) return
      draw.waveChart(c, model.waveSamples(150, 2.2))
    }).catch(function () {})
  },

  onRelay(e) {
    model.state.relay = e.detail.value
    model.push()
    this.setData({ relaySub: e.detail.value ? '已闭合，正常供电' : '已断开，输出无电' })
    this.refresh()
    this.drawHero()
  },

  onBuzz(e) {
    model.state.buzz = e.detail.value
    wx.showToast({
      title: e.detail.value ? '蜂鸣器预警已开启' : '蜂鸣器预警已关闭',
      icon: 'none'
    })
  },

  onCut() {
    model.state.relay = false
    model.push()
    this.setData({ relay: false, relaySub: '已断开，输出无电' })
    this.refresh()
    this.drawHero()
    wx.showToast({ title: '已执行保护断电', icon: 'none' })
  }
})
