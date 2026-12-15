/**
 * 全局配置：链节点、角色、环节字典与预置账号
 * 与前端 src/gongju/zidian.js 保持一致，避免前后端字典漂移
 */

const jiedianPeizhi = [
    {
        bianhao: 1,
        juese: 'gongyingshang',
        mingcheng: '海外供应商',
        jiedianShuoming: '节点 1 · API 3101 / P2P 3727',
        api: 'http://127.0.0.1:3101',
        p2pDuankou: 3727,
        morenDidian: '澳大利亚墨尔本工厂',
        yunxuHuanjie: ['chuchang_beian', 'haiwai_fahuo']
    },
    {
        bianhao: 2,
        juese: 'wuliu',
        mingcheng: '保税物流仓',
        jiedianShuoming: '节点 2 · API 3102 / P2P 3728',
        api: 'http://127.0.0.1:3102',
        p2pDuankou: 3728,
        morenDidian: '海口自贸港保税仓库',
        yunxuHuanjie: ['haiyun_yunshu', 'baoshui_ruku', 'wenkong_xunjian']
    },
    {
        bianhao: 3,
        juese: 'haiguan',
        mingcheng: '自贸港海关',
        jiedianShuoming: '节点 3 · API 3103 / P2P 3729',
        api: 'http://127.0.0.1:3103',
        p2pDuankou: 3729,
        morenDidian: '海口综合保税区查验场',
        yunxuHuanjie: ['baoguan_heyan', 'haiguan_fangxing']
    }
];

// 环节字典：编码 -> 中文名
const huanjieMingcheng = {
    chuchang_beian: '出厂备案',
    haiwai_fahuo: '海外离港发货',
    haiyun_yunshu: '国际海运运输',
    baoshui_ruku: '自贸港保税入库',
    wenkong_xunjian: '保税仓温控巡检',
    baoguan_heyan: '报关单证核验',
    haiguan_fangxing: '自贸港海关查验放行',
    shangpin_dengji: '商品建档',
    danzheng_cunzheng: '电子单证存证'
};

// 角色字典：三方可写，监管方只读
const jueseLiebiao = [
    { juese: 'gongyingshang', mingcheng: '海外供应商', quanxian: 'write' },
    { juese: 'wuliu', mingcheng: '保税物流仓', quanxian: 'write' },
    { juese: 'haiguan', mingcheng: '自贸港海关', quanxian: 'write' },
    { juese: 'jianguan', mingcheng: '监管方', quanxian: 'read' }
];

// 单证类型
const danzhengLeixing = {
    yuandiZheng: '原产地证明',
    weishengZheng: '卫生证书',
    baoguandan: '报关单',
    jianyanBaogao: '检验报告',
    qita: '其他单证'
};

// 角色演示账号（首次启动时写入 data/users.json，密码以 scrypt 哈希保存）
const yanshiZhanghao = [
    { zhanghao: 'gongyingshang', mima: '123456', xingming: '张伟', juese: 'gongyingshang', leixing: 'yanshi' },
    { zhanghao: 'wuliu', mima: '123456', xingming: '李娜', juese: 'wuliu', leixing: 'yanshi' },
    { zhanghao: 'haiguan', mima: '123456', xingming: '王强', juese: 'haiguan', leixing: 'yanshi' },
    { zhanghao: 'jianguan', mima: '123456', xingming: '赵敏', juese: 'jianguan', leixing: 'yanshi' }
];

// 课程设计小组成员账号：账号为姓名，密码为学号
// 角色按业务环节分配：供应商 2 人、物流仓 2 人、海关 1 人、监管方 1 人（监管方只读）
const xiaozuZhanghao = [
    { zhanghao: '孙和彤', mima: '2412507017', xingming: '孙和彤', juese: 'gongyingshang', leixing: 'chengyuan', xuehao: '2412507017' },
    { zhanghao: '盖英杰', mima: '2412507013', xingming: '盖英杰', juese: 'gongyingshang', leixing: 'chengyuan', xuehao: '2412507013' },
    { zhanghao: '王慧', mima: '2412507016', xingming: '王慧', juese: 'wuliu', leixing: 'chengyuan', xuehao: '2412507016' },
    { zhanghao: '杨雨欣', mima: '2412507015', xingming: '杨雨欣', juese: 'wuliu', leixing: 'chengyuan', xuehao: '2412507015' },
    { zhanghao: '刘千赫', mima: '2412507018', xingming: '刘千赫', juese: 'haiguan', leixing: 'chengyuan', xuehao: '2412507018' },
    { zhanghao: '徐浩然', mima: '2412507037', xingming: '徐浩然', juese: 'jianguan', leixing: 'chengyuan', xuehao: '2412507037' }
];

// 全部预置账号：启动时与 data/users.json 做幂等合并（缺的补上，已有的不覆盖密码）
const morenZhanghao = [...yanshiZhanghao, ...xiaozuZhanghao];

// 学校与课程信息（登录页、侧边栏展示用）
const xuexiaoXinxi = {
    mingcheng: '三亚学院',
    kecheng: '数字经济区块链课程设计',
    xiaohui: '/sanya-xiaohui.png'
};

const FUWU_DUANKOU = Number(process.env.BACKEND_PORT || 4100);
const JWT_MIYAO = process.env.JWT_SECRET || 'chaintrace-local-dev-secret';
const JWT_YOUXIAO_SHI = 12;

// 合约链（Hardhat 本地链）默认连接参数
const HETONG_RPC = process.env.CONTRACT_RPC || 'http://127.0.0.1:8546';
// Hardhat 节点第 0 个测试账户私钥（仅本地演示使用，切勿用于真实网络）
const HETONG_SIYAO = process.env.CONTRACT_PRIVATE_KEY
    || '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

function quJiedianByJuese(juese) {
    return jiedianPeizhi.find((jiedian) => jiedian.juese === juese) || null;
}

function quHuanjieMingcheng(huanjie) {
    return huanjieMingcheng[huanjie] || huanjie || '未知环节';
}

function quJueseMingcheng(juese) {
    const xiang = jueseLiebiao.find((xiangmu) => xiangmu.juese === juese);
    return xiang ? xiang.mingcheng : (juese || '未知角色');
}

function shiKeXieJuese(juese) {
    const xiang = jueseLiebiao.find((xiangmu) => xiangmu.juese === juese);
    return Boolean(xiang && xiang.quanxian === 'write');
}

module.exports = {
    jiedianPeizhi,
    huanjieMingcheng,
    jueseLiebiao,
    danzhengLeixing,
    yanshiZhanghao,
    xiaozuZhanghao,
    morenZhanghao,
    xuexiaoXinxi,
    FUWU_DUANKOU,
    JWT_MIYAO,
    JWT_YOUXIAO_SHI,
    HETONG_RPC,
    HETONG_SIYAO,
    quJiedianByJuese,
    quHuanjieMingcheng,
    quJueseMingcheng,
    shiKeXieJuese
};
