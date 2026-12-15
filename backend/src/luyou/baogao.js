const express = require('express');
const { duquLiebiao } = require('../gongju/cunchu.js');
const { yanzhengShangLianShuju } = require('../gongju/anquan.js');
const { quSuyuanShijianzhou, quJiaoyanXiangqing } = require('../gongju/lianKehu.js');
const { quJiedianByJuese, jiedianPeizhi, quHuanjieMingcheng, danzhengLeixing } = require('../peizhi.js');
const { jianQuanLingHuo, xieShenji } = require('../zhongjian/auth.js');

const luyou = express.Router();

/**
 * HTML 转义，防止报告里出现标签注入
 */
function taoyi(wenben) {
    return String(wenben === undefined || wenben === null ? '' : wenben)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function duanHaxi(haxi, qian = 12, hou = 10) {
    if (!haxi) {
        return '-';
    }
    return haxi.length <= qian + hou + 4 ? haxi : `${haxi.slice(0, qian)}…${haxi.slice(-hou)}`;
}

/**
 * GET /api/baogao/:suyuanMa?token=
 * 生成可打印的溯源核验报告（HTML），浏览器打开后可直接另存为 PDF
 */
luyou.get('/:suyuanMa', jianQuanLingHuo, async (req, res) => {
    const suyuanMa = String(req.params.suyuanMa || '').trim();
    try {
        const { laiyuanJuese, shijianzhou, zongQukuai } = await quSuyuanShijianzhou(suyuanMa);
        if (shijianzhou.length === 0) {
            res.status(404).send('未在链上找到该溯源码的记录');
            return;
        }
        const pici = duquLiebiao('pici.json').find((xiang) => xiang.suyuanMa === suyuanMa) || null;
        const danzheng = duquLiebiao('danzheng.json').filter((xiang) => xiang.suyuanMa === suyuanMa);
        const pingzheng = duquLiebiao('pingzheng.json').filter((xiang) => xiang.suyuanMa === suyuanMa);

        let lianJiaoyan = { valid: false, xiaoxi: '节点不可用' };
        try {
            const jiedian = quJiedianByJuese(laiyuanJuese) || jiedianPeizhi[0];
            const jiaoyan = await quJiaoyanXiangqing(jiedian);
            lianJiaoyan = { valid: jiaoyan.valid, xiaoxi: jiaoyan.valid ? '整链校验通过' : '整链校验异常' };
        } catch (err) {
            lianJiaoyan.xiaoxi = `链校验失败：${err.message}`;
        }

        const shijianHang = shijianzhou.map((shijian) => {
            const qianming = yanzhengShangLianShuju(shijian.yuanshiShuju);
            return `
            <tr>
                <td>#${shijian.index}</td>
                <td>${taoyi(shijian.huanjieMingcheng)}</td>
                <td>${taoyi(shijian.jueseMingcheng)}${shijian.caozuoRen ? `（${taoyi(shijian.caozuoRen)}）` : ''}</td>
                <td>${taoyi(shijian.didian)}</td>
                <td>${taoyi(shijian.shijian)}</td>
                <td class="mono">${taoyi(duanHaxi(shijian.hash))}</td>
                <td>${qianming.valid ? '签名有效' : '签名异常'}</td>
            </tr>`;
        }).join('');

        const danzhengHang = danzheng.map((xiang) => `
            <tr>
                <td>${taoyi(xiang.danzhengBianhao)}</td>
                <td>${taoyi(danzhengLeixing[xiang.danzhengLeixing] || xiang.danzhengLeixing)}</td>
                <td>${taoyi(xiang.danzhengMingcheng)}</td>
                <td class="mono">${taoyi(duanHaxi(xiang.danzhengHash, 14, 12))}</td>
                <td>${xiang.shangLian && xiang.shangLian.hash ? `区块 #${xiang.shangLian.index}` : '未上链'}</td>
            </tr>`).join('');

        const pingzhengHang = pingzheng.map((xiang) => `
            <tr>
                <td>#${xiang.id}</td>
                <td class="mono">${taoyi(duanHaxi(xiang.traceHash, 14, 12))}</td>
                <td>${taoyi(xiang.qianfaRen)}</td>
                <td>${taoyi(xiang.chuangjianShijian)}</td>
                <td class="mono">${taoyi(duanHaxi(xiang.txHash, 12, 10))}</td>
            </tr>`).join('');

        const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<title>溯源核验报告 · ${taoyi(suyuanMa)}</title>
<style>
  body { font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif; color: #1f2733; margin: 32px auto; max-width: 960px; line-height: 1.6; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 16px; margin: 28px 0 10px; padding-left: 10px; border-left: 3px solid #2563eb; }
  .meta { color: #5c6b7f; font-size: 13px; margin-bottom: 20px; }
  .badge { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; }
  .ok { background: #e8f8ef; color: #17a673; }
  .bad { background: #fdecec; color: #d64545; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 6px; }
  th, td { border: 1px solid #e3e8ef; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: #f5f7fb; font-weight: 600; }
  .mono { font-family: Consolas, 'Courier New', monospace; font-size: 12px; }
  .kv { display: grid; grid-template-columns: 120px 1fr; gap: 6px 12px; font-size: 13px; }
  .kv dt { color: #5c6b7f; }
  .kv dd { margin: 0; }
  .footer { margin-top: 32px; font-size: 12px; color: #8a97a8; border-top: 1px solid #e3e8ef; padding-top: 12px; }
  @media print { body { margin: 0; } .no-print { display: none; } }
</style>
</head>
<body>
  <h1>自贸港跨境电商溯源核验报告</h1>
  <div class="meta">
    溯源码：<strong>${taoyi(suyuanMa)}</strong>　·　生成时间：${taoyi(new Date().toLocaleString('zh-CN', { hour12: false }))}
   　·　生成人：${taoyi(req.yonghu.xingming)}（${taoyi(req.yonghu.jueseMingcheng)}）
  </div>

  <h2>一、核验结论</h2>
  <p>
    整链校验：<span class="badge ${lianJiaoyan.valid ? 'ok' : 'bad'}">${taoyi(lianJiaoyan.xiaoxi)}</span>
   　链上事件：<strong>${shijianzhou.length}</strong> 笔
   　全链区块：<strong>${zongQukuai}</strong> 个
   　数据来源节点：${taoyi(laiyuanJuese)}
  </p>

  <h2>二、批次档案</h2>
  ${pici ? `<dl class="kv">
    <dt>商品名称</dt><dd>${taoyi(pici.shangpinMingcheng)}</dd>
    <dt>品牌 / 规格</dt><dd>${taoyi(pici.pinpai || '-')} / ${taoyi(pici.guige || '-')}</dd>
    <dt>原产地</dt><dd>${taoyi(pici.yuanchandi || '-')}</dd>
    <dt>生产日期 / 保质期</dt><dd>${taoyi(pici.shengchanRiqi || '-')} / ${taoyi(pici.baozhiqi || '-')}</dd>
    <dt>供应商</dt><dd>${taoyi(pici.gongyingshang || '-')}</dd>
    <dt>建档人 / 时间</dt><dd>${taoyi(pici.jianDangRen || '-')} / ${taoyi(pici.chuangjianShijian || '-')}</dd>
  </dl>` : '<p>本地未登记该批次档案（链上记录仍然有效）。</p>'}

  <h2>三、链上流转时间轴</h2>
  <table>
    <thead><tr><th>区块</th><th>环节</th><th>操作方</th><th>地点</th><th>时间</th><th>区块哈希</th><th>签名</th></tr></thead>
    <tbody>${shijianHang}</tbody>
  </table>

  <h2>四、存证单证</h2>
  ${danzheng.length ? `<table>
    <thead><tr><th>编号</th><th>类型</th><th>名称</th><th>SHA-256 指纹</th><th>上链区块</th></tr></thead>
    <tbody>${danzhengHang}</tbody>
  </table>` : '<p>该批次暂无存证单证。</p>'}

  <h2>五、链上凭证（凭证合约）</h2>
  ${pingzheng.length ? `<table>
    <thead><tr><th>编号</th><th>溯源指纹</th><th>签发人</th><th>签发时间</th><th>交易哈希</th></tr></thead>
    <tbody>${pingzhengHang}</tbody>
  </table>` : '<p>该批次尚未签发链上凭证。</p>'}

  <div class="footer">
    本报告由链溯 ChainTrace 自动生成，数据取自存证联盟链与凭证合约。
    区块哈希与签名均可在节点上独立重算核验。
    <span class="no-print">　·　按 Ctrl + P 可另存为 PDF</span>
  </div>
</body>
</html>`;

        xieShenji(req, '生成溯源报告', suyuanMa, '成功');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
    } catch (err) {
        res.status(500).send(`生成报告失败：${err.message}`);
    }
});

module.exports = luyou;
