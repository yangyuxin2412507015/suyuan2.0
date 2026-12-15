<script setup>
import { duanHaxi } from '../gongju/geshihua.js';

// 单个链节点卡片
defineProps({
    jiedian: {
        type: Object,
        required: true
    },
    tongbuZhong: {
        type: Boolean,
        default: false
    }
});

const emit = defineEmits(['tongbu']);

function zhuangtaiWenben(jiedian) {
    if (!jiedian.zaixian) {
        return '离线';
    }
    return jiedian.valid ? '在线' : `区块 #${jiedian.invalidIndex ?? '?'} 异常`;
}

function zhuangtaiLeixing(jiedian) {
    if (!jiedian.zaixian) {
        return 'bad';
    }
    return jiedian.valid ? 'ok' : 'warn';
}
</script>

<template>
    <div class="ct-jiedian" :class="{ 'is-lixian': !jiedian.zaixian }">
        <div class="ct-jiedian-toubu">
            <div>
                <div class="ct-jiedian-ming">{{ jiedian.mingcheng }}</div>
                <div class="ct-jiedian-duankou ct-num">
                    API {{ jiedian.apiPort || '-' }} · P2P {{ jiedian.p2pPort || '-' }}
                </div>
            </div>
            <span class="ct-pill" :class="zhuangtaiLeixing(jiedian)">
                <i class="ct-pill-dot" :class="{ 'ct-maichong': jiedian.zaixian && jiedian.valid }"></i>
                {{ zhuangtaiWenben(jiedian) }}
            </span>
        </div>

        <div class="ct-jiedian-zhibiao">
            <div class="ct-jiedian-zhibiao-xiang">
                <span class="ct-dim">当前块高</span>
                <span class="ct-jiedian-shuzi ct-num">{{ jiedian.zaixian ? jiedian.blockCount : '-' }}</span>
            </div>
            <div class="ct-jiedian-zhibiao-xiang">
                <span class="ct-dim">P2P 邻居</span>
                <span class="ct-jiedian-shuzi ct-num">{{ jiedian.zaixian ? jiedian.peerCount : '-' }}</span>
            </div>
        </div>

        <div class="ct-jiedian-haxi">
            <span class="ct-dim">最新哈希</span>
            <span class="ct-mono" :title="jiedian.latestHash || ''">
                {{ jiedian.zaixian ? duanHaxi(jiedian.latestHash, 10, 8) : '-' }}
            </span>
        </div>

        <div v-if="!jiedian.zaixian || !jiedian.valid" class="ct-jiedian-yichang">
            {{ jiedian.jiaoyanYuanyin || jiedian.tihuanDingwei || jiedian.cuowu || '节点状态异常' }}
        </div>

        <div class="ct-jiedian-dibu">
            <span class="ct-jiedian-jiaoyan" :class="jiedian.zaixian && jiedian.valid ? 'is-ok' : 'is-bad'">
                {{ jiedian.zaixian ? (jiedian.valid ? '账本完整性已校验' : '账本校验异常') : '无法校验' }}
            </span>
            <el-button
                size="small"
                :type="jiedian.zaixian && !jiedian.valid ? 'warning' : 'primary'"
                :plain="jiedian.valid"
                :disabled="!jiedian.zaixian"
                :loading="tongbuZhong"
                @click="emit('tongbu', jiedian.juese)"
            >
                {{ jiedian.zaixian && !jiedian.valid ? '一键同步恢复' : '手动同步' }}
            </el-button>
        </div>
    </div>
</template>

<style scoped>
.ct-jiedian {
    height: 100%;
    padding: 16px 18px;
    border-radius: var(--ct-radius);
    border: 1px solid var(--ct-border);
    background: linear-gradient(180deg, var(--ct-panel), var(--ct-panel-2));
    box-shadow: var(--ct-shadow);
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.ct-jiedian.is-lixian {
    opacity: 0.72;
}

.ct-jiedian-toubu {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
}

.ct-jiedian-ming {
    font-size: 16px;
    font-weight: 650;
}

.ct-jiedian-duankou {
    margin-top: 3px;
    font-size: 12px;
    color: var(--ct-text-3);
}

.ct-jiedian-zhibiao {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
}

.ct-jiedian-zhibiao-xiang {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 10px 12px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--ct-bg-soft) 75%, transparent);
    border: 1px solid var(--ct-border);
    font-size: 12px;
}

.ct-jiedian-shuzi {
    font-size: 21px;
    font-weight: 700;
    color: var(--ct-accent);
}

.ct-jiedian-haxi {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12.5px;
}

.ct-jiedian-yichang {
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--ct-bad);
    background: color-mix(in srgb, var(--ct-bad) 10%, transparent);
    border: 1px solid color-mix(in srgb, var(--ct-bad) 28%, transparent);
}

.ct-jiedian-dibu {
    margin-top: auto;
    padding-top: 12px;
    border-top: 1px solid var(--ct-border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.ct-jiedian-jiaoyan {
    font-size: 12px;
    color: var(--ct-text-3);
}

.ct-jiedian-jiaoyan.is-ok {
    color: var(--ct-ok);
}

.ct-jiedian-jiaoyan.is-bad {
    color: var(--ct-bad);
}
</style>
