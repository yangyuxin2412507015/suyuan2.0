const express = require('express');
const shijianZhongxin = require('../gongju/shijian.js');
const { jianQuanLingHuo } = require('../zhongjian/auth.js');

const luyou = express.Router();

/**
 * GET /api/events?token=
 * 业务后端 SSE：把链节点事件与业务事件统一推送给前端
 * 浏览器 EventSource 无法自定义请求头，所以这里支持查询参数带令牌
 */
luyou.get('/', jianQuanLingHuo, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
    }

    shijianZhongxin.dingyue(res);

    // 心跳：每 20 秒发一次注释帧，避免中间层断开空闲连接
    const xintiao = setInterval(() => {
        try {
            res.write(': xintiao\n\n');
        } catch (err) {
            clearInterval(xintiao);
        }
    }, 20000);

    req.on('close', () => {
        clearInterval(xintiao);
        shijianZhongxin.quxiao(res);
    });
});

module.exports = luyou;
