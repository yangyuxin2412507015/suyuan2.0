const express = require('express');
const cors = require('cors');
const multer = require('multer');

const { luyou: authLuyou } = require('./luyou/auth.js');
const piciLuyou = require('./luyou/pici.js');
const suyuanLuyou = require('./luyou/suyuan.js');
const danzhengLuyou = require('./luyou/danzheng.js');
const jiedianLuyou = require('./luyou/jiedian.js');
const pingzhengLuyou = require('./luyou/pingzheng.js');
const tongjiLuyou = require('./luyou/tongji.js');
const shenjiLuyou = require('./luyou/shenji.js');
const baogaoLuyou = require('./luyou/baogao.js');
const eventsLuyou = require('./luyou/events.js');
const { FUWU_DUANKOU } = require('./peizhi.js');

/**
 * 组装 Express 应用（与监听端口解耦，便于测试）
 */
function chuangjianApp() {
    const app = express();
    app.use(cors());
    app.use(express.json({ limit: '5mb' }));

    // 健康检查：侧边栏据此判断后端是否在线
    app.get('/api/jiankang', (req, res) => {
        res.send({
            ok: true,
            zhuangtai: 'ok',
            fuwu: '链溯 ChainTrace 业务后端',
            duankou: FUWU_DUANKOU,
            shijian: new Date().toLocaleString('zh-CN', { hour12: false })
        });
    });

    app.use('/api/auth', authLuyou);
    app.use('/api/pici', piciLuyou);
    app.use('/api/suyuan', suyuanLuyou);
    app.use('/api/danzheng', danzhengLuyou);
    app.use('/api/jiedian', jiedianLuyou);
    app.use('/api/pingzheng', pingzhengLuyou);
    app.use('/api/tongji', tongjiLuyou);
    app.use('/api/shenji', shenjiLuyou);
    app.use('/api/baogao', baogaoLuyou);
    app.use('/api/events', eventsLuyou);

    // 未匹配接口
    app.use((req, res) => {
        res.status(404).send({ cuowu: `接口不存在: ${req.method} ${req.originalUrl}` });
    });

    // 统一错误处理（含上传体积超限）
    app.use((err, req, res, next) => {
        if (err instanceof multer.MulterError) {
            res.status(400).send({ cuowu: err.code === 'LIMIT_FILE_SIZE' ? '文件超过 20MB 限制' : `上传失败: ${err.message}` });
            return;
        }
        console.log('=-=-=-=-=-=', '后端异常:', err.message);
        res.status(500).send({ cuowu: err.message || '服务器内部错误' });
    });

    return app;
}

module.exports = { chuangjianApp };
