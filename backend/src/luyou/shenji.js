const express = require('express');
const shijianZhongxin = require('../gongju/shijian.js');
const { jueseLiebiao } = require('../peizhi.js');
const { jianQuan } = require('../zhongjian/auth.js');

const luyou = express.Router();

/**
 * GET /api/shenji/log?limit=&juese=&zhanghao=
 * 审计日志查询
 */
luyou.get('/log', jianQuan, (req, res) => {
    const shuju = shijianZhongxin.quShenji({
        limit: req.query.limit,
        juese: String(req.query.juese || '').trim(),
        zhanghao: String(req.query.zhanghao || '').trim()
    });
    res.send({ zongshu: shijianZhongxin.shenji.length, shuju });
});

/**
 * GET /api/shenji/juese
 * 角色字典（审计页筛选用）
 */
luyou.get('/juese', jianQuan, (req, res) => {
    res.send({ shuju: jueseLiebiao });
});

/**
 * GET /api/shenji/huodong
 * 最近活动流
 */
luyou.get('/huodong', jianQuan, (req, res) => {
    const geshu = Math.min(Number(req.query.geshu) || 30, 120);
    res.send({ shuju: shijianZhongxin.quHuoDong(geshu) });
});

module.exports = luyou;
