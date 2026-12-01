/**
 * Canvas 2D 绘图工具（不依赖任何第三方图表库）
 * 每个页面调用 initCanvas 后，把 { ctx, w, h } 交给对应的绘制函数。
 */

function initCanvas(page, id) {
  return new Promise(function (resolve) {
    var query = wx.createSelectorQuery()
    if (page && typeof page.createSelectorQuery === 'function') {
      try { query.in(page) } catch (e) {}
    }
    query.select('#' + id).fields({ node: true, size: true }).exec(function (res) {
      var info = res && res[0]
      if (!info || !info.node) { resolve(null); return }
      var canvas = info.node
      var ctx = canvas.getContext('2d')
      var dpr = 2
      try {
        dpr = (wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : wx.getSystemInfoSync().pixelRatio) || 2
      } catch (e) { dpr = 2 }
      canvas.width = Math.round(info.width * dpr)
      canvas.height = Math.round(info.height * dpr)
      ctx.scale(dpr, dpr)
      resolve({ canvas: canvas, ctx: ctx, w: info.width, h: info.height })
    })
  })
}

function niceMax(v) {
  if (v <= 200) return Math.ceil(v / 50) * 50
  if (v <= 1000) return Math.ceil(v / 200) * 200
  return Math.ceil(v / 500) * 500
}

function background(ctx, w, h) {
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#F8F7F1'
  ctx.fillRect(0, 0, w, h)
}

function grid(ctx, box, maxV) {
  var padL = box.padL, padT = box.padT, pw = box.pw, ph = box.ph, w = box.w, padR = box.padR
  ctx.font = '10px sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  for (var i = 0; i <= 4; i++) {
    var y = padT + ph * i / 4
    ctx.strokeStyle = 'rgba(20,24,26,0.10)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(padL, y)
    ctx.lineTo(w - padR, y)
    ctx.stroke()
    ctx.fillStyle = '#6C706C'
    ctx.fillText(String(Math.round(maxV * (1 - i / 4))), padL - 6, y)
  }
}

function lineChart(c, data, opt) {
  opt = opt || {}
  var ctx = c.ctx, w = c.w, h = c.h
  background(ctx, w, h)
  var padL = 38, padR = 12, padT = 16, padB = 22
  var pw = w - padL - padR, ph = h - padT - padB
  var maxV = opt.maxY || niceMax(Math.max.apply(null, data.concat([1])))
  grid(ctx, { padL: padL, padR: padR, padT: padT, pw: pw, ph: ph, w: w }, maxV)

  var n = data.length
  if (!n) return
  function px(i) { return padL + pw * (i / (n - 1 || 1)) }
  function py(v) { return padT + ph * (1 - Math.min(v, maxV) / maxV) }

  if (opt.threshold && opt.threshold <= maxV) {
    var ty = py(opt.threshold)
    ctx.save()
    ctx.setLineDash([4, 3])
    ctx.strokeStyle = '#B3461B'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(padL, ty)
    ctx.lineTo(w - padR, ty)
    ctx.stroke()
    ctx.restore()
    ctx.fillStyle = '#B3461B'
    ctx.font = '9px sans-serif'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.fillText('3000 W 预警', w - padR - 2, ty - 3)
  }

  ctx.beginPath()
  for (var i = 0; i < n; i++) {
    var x = px(i), y = py(data[i])
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
  }
  ctx.strokeStyle = '#1846C7'
  ctx.lineWidth = 1.6
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(px(0), py(data[0]))
  for (var j = 1; j < n; j++) ctx.lineTo(px(j), py(data[j]))
  ctx.lineTo(px(n - 1), padT + ph)
  ctx.lineTo(px(0), padT + ph)
  ctx.closePath()
  ctx.fillStyle = 'rgba(24,70,199,0.07)'
  ctx.fill()

  ctx.font = '10px sans-serif'
  ctx.fillStyle = '#6C706C'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'bottom'
  ctx.fillText(opt.leftLabel || '更早', padL, h - 4)
  ctx.textAlign = 'right'
  ctx.fillText('现在', w - padR, h - 4)
}

function stackedChart(c, series, colors, opt) {
  opt = opt || {}
  var ctx = c.ctx, w = c.w, h = c.h
  background(ctx, w, h)
  var padL = 40, padR = 12, padT = 16, padB = 22
  var pw = w - padL - padR, ph = h - padT - padB
  var n = series[0].length
  var sums = []
  for (var i = 0; i < n; i++) {
    var s = 0
    for (var k = 0; k < series.length; k++) s += series[k][i]
    sums.push(s)
  }
  var maxV = niceMax(Math.max.apply(null, sums.concat([1])))
  grid(ctx, { padL: padL, padR: padR, padT: padT, pw: pw, ph: ph, w: w }, maxV)

  var base = new Array(n)
  for (var b = 0; b < n; b++) base[b] = 0

  for (var si = 0; si < series.length; si++) {
    var arr = series[si]
    var tops = [], bots = []
    for (var p = 0; p < n; p++) {
      bots.push(base[p])
      base[p] = base[p] + arr[p]
      tops.push(base[p])
    }
    ctx.beginPath()
    for (var t = 0; t < n; t++) {
      var x = padL + pw * (t / (n - 1 || 1))
      var y = padT + ph * (1 - tops[t] / maxV)
      if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    for (var q = n - 1; q >= 0; q--) {
      var x2 = padL + pw * (q / (n - 1 || 1))
      var y2 = padT + ph * (1 - bots[q] / maxV)
      ctx.lineTo(x2, y2)
    }
    ctx.closePath()
    ctx.fillStyle = colors[si]
    ctx.fill()
  }

  ctx.font = '10px sans-serif'
  ctx.fillStyle = '#6C706C'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'bottom'
  ctx.fillText(opt.leftLabel || '-6 分', padL, h - 4)
  ctx.textAlign = 'right'
  ctx.fillText('现在', w - padR, h - 4)
}

function barChart(c, values, labels, opt) {
  opt = opt || {}
  var ctx = c.ctx, w = c.w, h = c.h
  background(ctx, w, h)
  var padL = 36, padR = 12, padT = 16, padB = 26
  var pw = w - padL - padR, ph = h - padT - padB
  var maxV = opt.maxY || niceMax(Math.max.apply(null, values.concat([1])))
  grid(ctx, { padL: padL, padR: padR, padT: padT, pw: pw, ph: ph, w: w }, maxV)

  var n = values.length
  var slot = pw / n
  var bw = Math.max(6, slot * 0.5)
  ctx.font = '10px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  for (var i = 0; i < n; i++) {
    var v = Math.min(values[i], maxV)
    var bh = ph * (v / maxV)
    var x = padL + slot * i + (slot - bw) / 2
    var y = padT + ph - bh
    ctx.fillStyle = (opt.highlight === i) ? '#1846C7' : (opt.color || '#B9C3D6')
    ctx.fillRect(x, y, bw, bh)
    if (labels) {
      ctx.fillStyle = '#6C706C'
      ctx.fillText(labels[i], padL + slot * i + slot / 2, padT + ph + 6)
    }
  }
}

function waveChart(c, samples) {
  var ctx = c.ctx, w = c.w, h = c.h
  background(ctx, w, h)
  var mid = h / 2
  ctx.strokeStyle = 'rgba(20,24,26,0.16)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, mid)
  ctx.lineTo(w, mid)
  ctx.stroke()

  if (!samples || !samples.length) return
  var n = samples.length
  ctx.beginPath()
  for (var i = 0; i < n; i++) {
    var x = (i / (n - 1)) * w
    var y = mid - samples[i] * (mid - 6)
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
  }
  ctx.strokeStyle = '#1846C7'
  ctx.lineWidth = 1.4
  ctx.stroke()
}

module.exports = {
  initCanvas: initCanvas,
  lineChart: lineChart,
  stackedChart: stackedChart,
  barChart: barChart,
  waveChart: waveChart
}
