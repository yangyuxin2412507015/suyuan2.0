/**
 * 后端接口冒烟测试：npm run ceshi
 * 前提：三个链节点、合约链（已部署）、业务后端均已启动
 * 覆盖：健康检查 → 登录 → 节点状态 → 账本 → 溯源时间轴 → 单证核验 → 凭证 → 统计 → 审计
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const JICHU = process.env.BACKEND_URL || 'http://127.0.0.1:4100';
const SUYUAN_MA = process.env.SUYUAN_MA || 'FTP-2026-0001';

async function qingqiu(lujing, xuanxiang = {}, token = '') {
    const headers = { ...(xuanxiang.headers || {}) };
    const shiFormData = typeof FormData !== 'undefined' && xuanxiang.body instanceof FormData;
    if (!shiFormData) {
        headers['Content-Type'] = 'application/json';
    }
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    const xiangying = await fetch(`${JICHU}${lujing}`, { ...xuanxiang, headers });
    const wenben = await xiangying.text();
    let shuju = null;
    if (wenben) {
        try {
            shuju = JSON.parse(wenben);
        } catch (err) {
            shuju = { raw: wenben };
        }
    }
    return { status: xiangying.status, shuju };
}

function biaoti(wenben) {
    console.log(`\n========== ${wenben} ==========`);
}

function jiancha(mingcheng, tiaojian, xiangqing = '') {
    console.log(`  ${tiaojian ? '✔' : '✘'} ${mingcheng}${xiangqing ? `（${xiangqing}）` : ''}`);
    return tiaojian ? 0 : 1;
}

async function zhixing() {
    let shibai = 0;

    biaoti('1. 健康检查');
    const jiankang = await qingqiu('/api/jiankang');
    shibai += jiancha('后端在线', jiankang.status === 200 && jiankang.shuju.zhuangtai === 'ok');

    biaoti('2. 登录与鉴权');
    const denglu = await qingqiu('/api/auth/denglu', {
        method: 'POST',
        body: JSON.stringify({ zhanghao: 'haiguan', mima: '123456' })
    });
    const token = denglu.shuju && denglu.shuju.token;
    shibai += jiancha('海关账号登录成功', Boolean(token));
    const wuToken = await qingqiu('/api/tongji/gaikuang');
    shibai += jiancha('未带令牌访问被拒绝（401）', wuToken.status === 401);

    biaoti('3. 节点状态与全网一致性');
    const zhuangtai = await qingqiu('/api/jiedian/zhuangtai', {}, token);
    const jiedian = zhuangtai.shuju.jiedianLiebiao || [];
    shibai += jiancha('三个节点均在线', jiedian.length === 3 && jiedian.every((xiang) => xiang.zaixian), `${zhuangtai.shuju.zaixianShu}/3`);
    shibai += jiancha('全网账本一致', zhuangtai.shuju.quanwangYizhi === true);

    biaoti('4. 区块账本');
    const qukuai = await qingqiu('/api/jiedian/qukuai', {}, token);
    shibai += jiancha('读取账本成功', qukuai.status === 200 && Array.isArray(qukuai.shuju.qukuaiLiebiao), `共 ${qukuai.shuju.zongshu} 块`);
    shibai += jiancha('整链校验通过', qukuai.shuju.lianYouxiao === true, `数据源 ${qukuai.shuju.laiyuanMingcheng}`);

    biaoti('5. 溯源时间轴与签名');
    const suyuan = await qingqiu(`/api/suyuan/${SUYUAN_MA}`, {}, token);
    const shijianzhou = suyuan.shuju.shijianzhou || [];
    shibai += jiancha('时间轴可查询', suyuan.status === 200 && shijianzhou.length > 0, `${shijianzhou.length} 笔事件`);
    shibai += jiancha('所有事件签名校验通过', shijianzhou.every((xiang) => xiang.qianmingYouxiao));

    biaoti('6. 角色权限（越权写入应被拒绝）');
    const yuequan = await qingqiu('/api/suyuan/shijian', {
        method: 'POST',
        body: JSON.stringify({ suyuanMa: SUYUAN_MA, huanjie: 'baoshui_ruku' })
    }, token);
    shibai += jiancha('海关写物流环节被拒绝', yuequan.status === 400);

    biaoti('7. 单证核验');
    const danzheng = suyuan.shuju.danzheng || [];
    if (danzheng.length > 0) {
        const linshi = path.join(os.tmpdir(), `ceshi-${Date.now()}.txt`);
        const yuanwenjian = path.join(__dirname, '..', 'uploads', danzheng[0].wenjianMing);
        if (fs.existsSync(yuanwenjian)) {
            fs.copyFileSync(yuanwenjian, linshi);
            const biaodan = new FormData();
            biaodan.append('wenjian', new Blob([fs.readFileSync(linshi)]), danzheng[0].yuanshiMing);
            biaodan.append('suyuanMa', SUYUAN_MA);
            const heyan = await qingqiu('/api/danzheng/heyan', { method: 'POST', body: biaodan }, token);
            shibai += jiancha('原件与链上指纹一致', heyan.shuju.shuju && heyan.shuju.shuju.yizhi === true);
            fs.unlinkSync(linshi);
        } else {
            console.log('  - 单证原件文件不存在，跳过核验');
        }
    } else {
        console.log('  - 该批次暂无单证，跳过核验');
    }

    biaoti('8. 凭证合约');
    const hetong = await qingqiu('/api/pingzheng/hetong', {}, token);
    shibai += jiancha('凭证合约在线', hetong.shuju.shuju.keyong === true, hetong.shuju.shuju.cuowu || hetong.shuju.shuju.address || '');
    if (hetong.shuju.shuju.keyong) {
        const yanzheng = await qingqiu(`/api/pingzheng/yanzheng?suyuanMa=${SUYUAN_MA}`, {}, token);
        shibai += jiancha('合约核验通过', yanzheng.shuju.shuju.cunzai === true, yanzheng.shuju.shuju.xiaoxi);
    }

    biaoti('9. 统计与审计');
    const tongji = await qingqiu('/api/tongji/gaikuang', {}, token);
    shibai += jiancha('统计大盘可读', tongji.status === 200 && tongji.shuju.kpi);
    const shenji = await qingqiu('/api/shenji/log?limit=10', {}, token);
    shibai += jiancha('审计日志可读', shenji.status === 200 && Array.isArray(shenji.shuju.shuju), `共 ${shenji.shuju.zongshu} 条`);

    biaoti('10. 报告导出');
    const baogao = await qingqiu(`/api/baogao/${SUYUAN_MA}`, {}, token);
    shibai += jiancha('核验报告可生成', baogao.status === 200 && String(baogao.shuju.raw || '').includes('溯源核验报告'));

    console.log(`\n冒烟测试结束：${shibai === 0 ? '全部通过' : `${shibai} 项失败`}`);
    process.exit(shibai === 0 ? 0 : 1);
}

zhixing().catch((err) => {
    console.log('=-=-=-=-=-=', '测试执行失败:', err.message);
    console.log('请确认各服务已启动：三个链节点、hardhat node（已部署）、业务后端');
    process.exit(1);
});
