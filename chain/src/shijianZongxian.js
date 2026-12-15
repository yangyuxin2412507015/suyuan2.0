/**
 * 极简事件总线 + SSE 推送中心
 * 节点内部发生的事件（出块、邻居变化、链替换）通过它推送给所有 /events 订阅者
 */
class ShijianZongxian {
    constructor(lishiChangdu = 60) {
        this.dingyueZhe = new Set();
        this.lishi = [];
        this.lishiChangdu = lishiChangdu;
    }

    /**
     * 新增一个 SSE 订阅者
     */
    dingyue(res) {
        this.dingyueZhe.add(res);
        res.write(`event: hello\ndata: ${JSON.stringify({ shijian: 'hello', shijianchuo: Date.now() })}\n\n`);
    }

    quxiao(res) {
        this.dingyueZhe.delete(res);
    }

    /**
     * 广播事件并写入历史（供 /activity 查询最近活动）
     */
    tuixiao(shijian, shuju) {
        const jilu = { shijian, shuju, shijianchuo: Date.now() };
        this.lishi.unshift(jilu);
        if (this.lishi.length > this.lishiChangdu) {
            this.lishi.length = this.lishiChangdu;
        }
        const wenben = `event: ${shijian}\ndata: ${JSON.stringify(jilu)}\n\n`;
        for (const res of this.dingyueZhe) {
            try {
                res.write(wenben);
            } catch (err) {
                this.dingyueZhe.delete(res);
            }
        }
    }

    /**
     * 最近活动列表
     */
    zuixinHuoDong(geshu = 20) {
        return this.lishi.slice(0, geshu);
    }

    get dingyueShu() {
        return this.dingyueZhe.size;
    }
}

module.exports = ShijianZongxian;
