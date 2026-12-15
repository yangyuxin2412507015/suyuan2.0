/**
 * 角色与环节字典（与后端 src/peizhi.js 保持一致）
 */
export const huanjieMingcheng = {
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

export const jueseLiebiao = [
    {
        juese: 'gongyingshang',
        mingcheng: '海外供应商',
        jiedianShuoming: '节点 1 · API 3001 / P2P 2727',
        morenDidian: '澳大利亚墨尔本工厂',
        yunxuHuanjie: ['chuchang_beian', 'haiwai_fahuo'],
        keXie: true
    },
    {
        juese: 'wuliu',
        mingcheng: '保税物流仓',
        jiedianShuoming: '节点 2 · API 3002 / P2P 2728',
        morenDidian: '海口自贸港保税仓库',
        yunxuHuanjie: ['haiyun_yunshu', 'baoshui_ruku', 'wenkong_xunjian'],
        keXie: true
    },
    {
        juese: 'haiguan',
        mingcheng: '自贸港海关',
        jiedianShuoming: '节点 3 · API 3003 / P2P 2729',
        morenDidian: '海口综合保税区查验场',
        yunxuHuanjie: ['baoguan_heyan', 'haiguan_fangxing'],
        keXie: true
    },
    {
        juese: 'jianguan',
        mingcheng: '监管方',
        jiedianShuoming: '只读角色 · 不参与出块',
        morenDidian: '',
        yunxuHuanjie: [],
        keXie: false
    }
];

export const danzhengLeixing = {
    yuandiZheng: '原产地证明',
    weishengZheng: '卫生证书',
    baoguandan: '报关单',
    jianyanBaogao: '检验报告',
    qita: '其他单证'
};

export function quJuesePeizhi(juese) {
    return jueseLiebiao.find((xiang) => xiang.juese === juese) || null;
}

export function quJueseMingcheng(juese) {
    const peizhi = quJuesePeizhi(juese);
    return peizhi ? peizhi.mingcheng : (juese || '未知角色');
}

export function quHuanjieMingcheng(huanjie) {
    return huanjieMingcheng[huanjie] || huanjie || '未知环节';
}
