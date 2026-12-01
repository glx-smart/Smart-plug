# 基于非侵入式负荷监测的智能插座 · 微信小程序

面向课题成果展示与交互演示的小程序工程，可直接导入「微信开发者工具」运行。

## 运行步骤

1. 安装 **微信开发者工具**（稳定版，官网下载）。
2. 打开工具 → 选择「导入项目」。
3. 目录选择本文件夹（包含 `app.json` 的这一层）。
4. AppID 一栏点「测试号」；工程内已预填 `touristappid`，游客模式也能编译。
5. 点「编译」，模拟器出现首页即成功；手机上看效果点工具栏「预览」，用微信扫码。

## 页面结构

| 页面 | 路径 | 内容 |
| --- | --- | --- |
| 概览 | `pages/index/index` | 实时总功率、今日能耗、运行电器、继电器与蜂鸣器控制 |
| 监测 | `pages/monitor/monitor` | 总功率曲线（含 3000 W 预警线）、电压波形、谐波频谱与 THD |
| 识别 | `pages/identify/identify` | 总负荷分解堆叠图、5 台电器开关与置信度（1 秒刷新） |
| 统计 | `pages/stats/stats` | 近 7 天用电、今日分项占比、异常记录、节能建议 |

## 文件说明

```
app.js / app.json / app.wxss   全局入口、页面与 tabBar 配置、公共样式
project.config.json            工程配置（AppID 为 touristappid）
utils/model.js                 数据与算法模型：电器特征库、采样、谐波、波形
utils/draw.js                  Canvas 2D 绘图：折线、堆叠面积、柱状、波形
pages/...                      四个页面的 wxml / wxss / js / json
```

## 接入真实硬件

当前 `utils/model.js` 里的 `sample()` 用模拟数据生成电压、电流与功率，便于答辩演示。

接 ESP32 时，把 `sample()` 换成从接口取数即可，其余页面和绘图不用改：

```js
// 例：由 ESP32 经 Wi-Fi 上报，小程序用 wx.request 拉取
wx.request({
  url: 'https://your-server/api/reading',
  success(res) {
    // res.data: { voltage, current, power, appliances: [...] }
  }
})
```

真实数据里若已包含 NMF 分解结果，直接写入 `hist` 的 `c` 数组，分解图会自动更新。

## 说明

- 识别准确率、分解误差等指标取自项目申报书目标值，页面已标注，避免与实测混淆。
- 图表全部用原生 Canvas 2D 手绘，没有引入第三方库，包体小、无网络依赖。
- 未使用自定义 tabBar 与 npm 构建，导入后无需执行「构建 npm」。
