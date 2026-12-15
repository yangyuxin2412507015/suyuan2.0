const { duquLiebiao, baocunShuju } = require('./cunchu.js');

/**
 * 事件中心：统一管理
 * 1) SSE 推送（前端实时订阅）
 * 2) 活动流（内存中保留最近若干条，供首页与顶栏展示）
 * 3) 审计日志（落盘到 data/shenji.json，保留最近 500 条）
 */
class ShijianZhongxin {
    constructor() {
        this.dingyueZhe = new Set();
        this.huoDong = [];
        this.huoDongChangdu = 120;
        this.shenjiWenjian = 'shenji.json';
        this.shenjiChangdu = 500;
        this.shenji = duquLiebiao(this.shenjiWenjian);
    }

    /* ------------------------- SSE ------------------------- */

    dingyue(res) {
        this.dingyueZhe.add(res);
        res.write(`event: hello\ndata: ${JSON.stringify({ shijianchuo: Date.now() })}\n\n`);
    }

    quxiao(res) {
        this.dingyueZhe.delete(res);
    }

    tuixiao(shijian, shuju) {
        const wenben = `event: ${shijian}\ndata: ${JSON.stringify(shuju)}\n\n`;
        for (const res of this.dingyueZhe) {
            try {
                res.write(wenben);
            } catch (err) {
                this.dingyueZhe.delete(res);
            }
        }
    }

    get dingyueShu() {
        return this.dingyueZhe.size;
    }

    /* ------------------------- 活动流 ------------------------- */

    /**
     * 记录一条活动并实时推送
     */
    jiluHuoDong(leixing, shuju) {
        const jilu = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            leixing,
            shuju,
            shijianchuo: Date.now()
        };
        this.huoDong.unshift(jilu);
        if (this.huoDong.length > this.huoDongChangdu) {
            this.huoDong.length = this.huoDongChangdu;
        }
        this.tuixiao('huodong', jilu);
        return jilu;
    }

    quHuoDong(geshu = 30) {
        return this.huoDong.slice(0, geshu);
    }

    /* ------------------------- 审计日志 ------------------------- */

    /**
     * 写入审计日志：谁、什么时间、做了什么、对谁、结果如何
     */
    xieShenji({ yonghu, juese, dongzuo, duixiang, jieguo, ip }) {
        const jilu = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            shijianchuo: Date.now(),
            shijian: new Date().toLocaleString('zh-CN', { hour12: false }),
            yonghu: yonghu || '匿名',
            juese: juese || '-',
            dongzuo,
            duixiang: duixiang || '-',
            jieguo: jieguo || '成功',
            ip: ip || '-'
        };
        this.shenji.unshift(jilu);
        if (this.shenji.length > this.shenjiChangdu) {
            this.shenji.length = this.shenjiChangdu;
        }
        baocunShuju(this.shenjiWenjian, this.shenji);
        return jilu;
    }

    quShenji({ limit = 100, juese = '', zhanghao = '' } = {}) {
        let liebiao = this.shenji;
        if (juese) {
            liebiao = liebiao.filter((xiang) => xiang.juese === juese);
        }
        if (zhanghao) {
            liebiao = liebiao.filter((xiang) => xiang.yonghu === zhanghao);
        }
        return liebiao.slice(0, Math.min(Number(limit) || 100, this.shenjiChangdu));
    }
}

module.exports = new ShijianZhongxin();
