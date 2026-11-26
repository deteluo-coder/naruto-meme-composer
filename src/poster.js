/**
 * 火影玩家字词组成器 —— 本地 Canvas 摸头村战报海报生成器
 * 纯前端离线绘制高清分享卡片 PNG，无需任何后端或第三方依赖
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NarutoPoster = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /**
   * 绘制圆角矩形路径
   */
  function roundRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  /**
   * 将当前批次的生成词语渲染成一张木叶忍卷风高清海报并触发下载
   */
  function exportBatchPoster(items, meta) {
    if (!items || items.length === 0) return false;

    var visibleItems = items.slice(0, 6);
    var width = 1080;
    var rowCount = Math.ceil(visibleItems.length / 2);
    var cardHeight = 228;
    var gap = 28;
    var headerHeight = 230;
    var footerHeight = 140;
    var height = headerHeight + rowCount * cardHeight + (rowCount - 1) * gap + footerHeight;

    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    if (!ctx) return false;

    var isDark = meta && meta.theme === 'dark';

    // 1. 背景纸纹底色
    var bgGrad = ctx.createLinearGradient(0, 0, width, height);
    if (isDark) {
      bgGrad.addColorStop(0, '#141215');
      bgGrad.addColorStop(1, '#1f1618');
    } else {
      bgGrad.addColorStop(0, '#f7f1e3');
      bgGrad.addColorStop(1, '#ede1c7');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 细微忍卷网格暗纹
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(116, 74, 38, 0.06)';
    ctx.lineWidth = 1;
    for (var gx = 36; gx < width; gx += 36) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }
    for (var gy = 36; gy < height; gy += 36) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();
    }

    // 外框朱印双边框
    ctx.strokeStyle = isDark ? '#d93829' : '#b83227';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, width - 48, height - 48);
    ctx.strokeStyle = isDark ? 'rgba(235, 168, 72, 0.45)' : 'rgba(184, 50, 39, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(34, 34, width - 68, height - 68);

    // 2. 顶部印章与标题
    ctx.fillStyle = isDark ? '#e64833' : '#b83227';
    roundRect(ctx, 64, 64, 152, 36, 6);
    ctx.fill();
    ctx.fillStyle = '#fff9f0';
    ctx.font = '700 18px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('摸头村 · 秘卷', 84, 88);

    ctx.fillStyle = isDark ? '#f5efe6' : '#201815';
    ctx.font = '900 46px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('火影玩家字词组成器', 64, 156);

    ctx.fillStyle = isDark ? '#c3b6a6' : '#6b5848';
    ctx.font = '500 22px "Microsoft YaHei", "PingFang SC", sans-serif';
    var subtitle = '模式：' + ((meta && meta.presetName) || '自定义忍法') + '   ·   本次结印产出 ' + items.length + ' 枚抽象词';
    ctx.fillText(subtitle, 64, 196);

    // 右上角红色朱砂方印
    ctx.save();
    ctx.translate(width - 148, 72);
    ctx.rotate(0.06);
    ctx.strokeStyle = isDark ? '#ef533e' : '#b83227';
    ctx.lineWidth = 4;
    roundRect(ctx, 0, 0, 84, 84, 10);
    ctx.stroke();
    ctx.fillStyle = isDark ? '#ef533e' : '#b83227';
    ctx.font = '900 28px "Microsoft YaHei", serif';
    ctx.fillText('摸头', 14, 38);
    ctx.fillText('认证', 14, 70);
    ctx.restore();

    // 3. 绘制词语卡片（2列）
    var startY = headerHeight;
    var cardWidth = (width - 128 - gap) / 2;

    for (var i = 0; i < visibleItems.length; i++) {
      var item = visibleItems[i];
      var col = i % 2;
      var row = Math.floor(i / 2);
      var cx = 64 + col * (cardWidth + gap);
      var cy = startY + row * (cardHeight + gap);

      // 卡片底板
      ctx.fillStyle = isDark ? '#211c1e' : '#fffdf8';
      roundRect(ctx, cx, cy, cardWidth, cardHeight, 16);
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(240, 185, 108, 0.28)' : 'rgba(130, 88, 52, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 左侧朱红竖条
      ctx.fillStyle = item.usedCombos && item.usedCombos.length > 0 ? '#d96b27' : '#b83227';
      roundRect(ctx, cx + 14, cy + 18, 6, cardHeight - 36, 3);
      ctx.fill();

      // 顶栏标签
      ctx.fillStyle = isDark ? '#f0b86c' : '#9a4319';
      ctx.font = '700 18px "Microsoft YaHei", sans-serif';
      ctx.fillText('式 · ' + item.patternLabel, cx + 34, cy + 44);

      ctx.fillStyle = isDark ? '#ff7d6b' : '#b83227';
      ctx.font = '700 17px "Microsoft YaHei", sans-serif';
      var rankLabel = (item.rank && item.rank.label) || '影级抽象';
      var rankWidth = ctx.measureText(rankLabel).width;
      ctx.fillText(rankLabel, cx + cardWidth - rankWidth - 24, cy + 44);

      // 词语主体（自动适配字号防溢出）
      ctx.fillStyle = isDark ? '#fff7eb' : '#1b1411';
      var fontSize = item.text.length <= 4 ? 54 : (item.text.length <= 7 ? 40 : 30);
      ctx.font = '900 ' + fontSize + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.fillText(item.text, cx + 34, cy + 124, cardWidth - 60);

      // 底部创意信息与点评
      var originTag = item.usedCombos && item.usedCombos.length > 0
        ? '混入常用梗：' + item.usedCombos.join(' / ')
        : '纯血随机造物 · 创意度 ' + item.creativity + '%';
      ctx.fillStyle = isDark ? '#a89c90' : '#7b6857';
      ctx.font = '600 17px "Microsoft YaHei", sans-serif';
      ctx.fillText(originTag, cx + 34, cy + 168, cardWidth - 54);

      ctx.fillStyle = isDark ? '#8b7f74' : '#8d7a69';
      ctx.font = '500 15px "Microsoft YaHei", sans-serif';
      ctx.fillText(item.commentary || '', cx + 34, cy + 198, cardWidth - 54);
    }

    // 4. 页脚水印
    ctx.fillStyle = isDark ? '#9a8e82' : '#7a6755';
    ctx.font = '600 18px "Microsoft YaHei", sans-serif';
    var dateStr = new Date().toLocaleString('zh-CN', { hour12: false });
    ctx.fillText('木叶飞舞之处，抽象亦生生不息  ·  ' + dateStr, 64, height - 56);

    ctx.fillStyle = isDark ? '#e64833' : '#b83227';
    ctx.font = '700 18px "Microsoft YaHei", sans-serif';
    var rightFoot = 'Naruto Meme Composer';
    var rfWidth = ctx.measureText(rightFoot).width;
    ctx.fillText(rightFoot, width - 64 - rfWidth, height - 56);

    // 触发浏览器下载 PNG
    var link = document.createElement('a');
    link.download = '摸头村抽象词战报_' + Date.now() + '.png';
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }

  return {
    exportBatchPoster: exportBatchPoster
  };
});
