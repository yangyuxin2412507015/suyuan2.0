<script setup>
import { xiangduiShijian } from '../gongju/geshihua.js';
import { quHuanjieMingcheng, quJueseMingcheng } from '../gongju/zidian.js';

// 实时活动流：把链上事件与业务写入翻译成一句人话
defineProps({
    huodong: {
        type: Array,
        default: () => []
    }
});

const tubiaoBiao = {
    'lian-block': 'Link',
    'lian-peer': 'Connection',
    'lian-chain': 'Refresh',
    shijian: 'EditPen',
    pici: 'Goods',
    danzheng: 'Document',
    pingzheng: 'Medal',
    maoding: 'Lock'
};

function shuoming(jilu) {
    const s = jilu.shuju || {};
    switch (jilu.leixing) {
        case 'lian-block':
            return `${s.mingcheng || '节点'} 出块 #${s.qukuaiIndex}${s.suyuanMa ? ` · ${s.suyuanMa} ${quHuanjieMingcheng(s.huanjie)}` : ''}`;
        case 'lian-peer':
            return `${s.mingcheng || '节点'} ${s.leixing === 'connect' ? '接入' : '断开'}邻居 ${s.host}:${s.port}`;
        case 'lian-chain':
            return `${s.mingcheng || '节点'} 完成整链同步，当前 ${s.blockCount} 块`;
        case 'shijian':
            return `${s.yonghu || '用户'}（${quJueseMingcheng(s.juese)}）上链「${s.huanjieMingcheng}」· ${s.suyuanMa}`;
        case 'pici':
            return `${s.yonghu || '用户'} 建档批次 ${s.suyuanMa} · ${s.shangpinMingcheng}`;
        case 'danzheng':
            return `${s.yonghu || '用户'} 上传单证 ${s.danzhengMingcheng}${s.shangLian ? '（已上链）' : '（未上链）'}`;
        case 'pingzheng':
            return `${s.yonghu || '用户'} 签发链上凭证 #${s.pingzhengId} · ${s.suyuanMa}`;
        case 'maoding':
            return `${s.yonghu || '用户'} 锚定存证链区块 #${s.blockIndex}`;
        default:
            return jilu.leixing;
    }
}
</script>

<template>
    <div class="ct-huodong">
        <div v-for="jilu in huodong" :key="jilu.id" class="ct-huodong-hang">
            <span class="ct-huodong-tubiao">
                <el-icon><component :is="tubiaoBiao[jilu.leixing] || 'InfoFilled'" /></el-icon>
            </span>
            <span class="ct-huodong-wenzi">{{ shuoming(jilu) }}</span>
            <span class="ct-huodong-shijian">{{ xiangduiShijian(jilu.shijianchuo) }}</span>
        </div>
        <div v-if="huodong.length === 0" class="ct-empty">暂无活动，链上出块或业务写入后会实时出现在这里</div>
    </div>
</template>

<style scoped>
.ct-huodong {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-height: 360px;
    overflow-y: auto;
}

.ct-huodong-hang {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 6px;
    border-radius: 8px;
    font-size: 13px;
    transition: background-color 0.14s ease;
}

.ct-huodong-hang:hover {
    background: color-mix(in srgb, var(--ct-accent) 10%, transparent);
}

.ct-huodong-tubiao {
    width: 26px;
    height: 26px;
    flex-shrink: 0;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    color: var(--ct-accent-2);
    background: color-mix(in srgb, var(--ct-accent-2) 14%, transparent);
}

.ct-huodong-wenzi {
    flex: 1;
    min-width: 0;
    color: var(--ct-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.ct-huodong-shijian {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--ct-text-3);
}
</style>
