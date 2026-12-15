<script setup>
import { duanHaxi } from '../gongju/geshihua.js';

// 溯源时间轴：逐笔展示链上事件、签名与可信标识
defineProps({
    shijianzhou: {
        type: Array,
        default: () => []
    }
});
</script>

<template>
    <div class="ct-shijianzhou">
        <div v-for="shijian in shijianzhou" :key="shijian.hash" class="ct-shijian-xiang">
            <div class="ct-shijian-zhou">
                <span class="ct-shijian-dian" :class="shijian.qianmingYouxiao === false ? 'is-bad' : 'is-ok'"></span>
                <span class="ct-shijian-xian"></span>
            </div>

            <div class="ct-shijian-neirong">
                <div class="ct-shijian-toubu">
                    <span class="ct-shijian-biaoti">区块 #{{ shijian.index }} · {{ shijian.huanjieMingcheng }}</span>
                    <span class="ct-pill info">{{ shijian.jueseMingcheng }}</span>
                    <span v-if="shijian.caozuoRen" class="ct-pill ok">{{ shijian.caozuoRen }}</span>
                    <span class="ct-dim ct-num">{{ shijian.shijian }}</span>
                </div>

                <div class="ct-shijian-shuju">
                    <div><b>操作地点：</b>{{ shijian.didian || '-' }}</div>
                    <div v-if="shijian.beizhu"><b>备注：</b>{{ shijian.beizhu }}</div>
                    <div><b>区块哈希：</b><span class="ct-mono" :title="shijian.hash">{{ duanHaxi(shijian.hash, 16, 12) }}</span></div>
                    <div><b>前块哈希：</b><span class="ct-mono" :title="shijian.previousHash">{{ duanHaxi(shijian.previousHash, 16, 12) }}</span></div>
                    <div>
                        <b>PoW Nonce：</b><span class="ct-num">{{ shijian.nonce }}</span>
                        <span class="ct-fenge">·</span>
                        <b>时间戳：</b><span class="ct-num">{{ shijian.timestamp }}</span>
                    </div>
                    <div v-if="shijian.qianming">
                        <b>Ed25519 签名：</b>
                        <span class="ct-mono" :title="shijian.qianming">{{ duanHaxi(shijian.qianming, 18, 12) }}</span>
                        <span class="ct-pill" :class="shijian.qianmingYouxiao ? 'ok' : 'bad'" style="margin-left: 8px">
                            {{ shijian.qianmingYouxiao ? '签名校验通过' : '签名异常' }}
                        </span>
                    </div>
                    <div v-if="shijian.danzhengBianhao">
                        <b>关联单证：</b>{{ shijian.danzhengBianhao }}
                        <span v-if="shijian.danzhengHash" class="ct-mono">（{{ duanHaxi(shijian.danzhengHash, 10, 8) }}）</span>
                    </div>
                </div>
            </div>
        </div>
        <div v-if="shijianzhou.length === 0" class="ct-empty">该溯源码暂无链上记录</div>
    </div>
</template>

<style scoped>
.ct-shijianzhou {
    display: flex;
    flex-direction: column;
}

.ct-shijian-xiang {
    display: flex;
    gap: 14px;
}

.ct-shijian-zhou {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 18px;
    flex-shrink: 0;
}

.ct-shijian-dian {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    margin-top: 6px;
    background: var(--ct-accent);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--ct-accent) 20%, transparent);
}

.ct-shijian-dian.is-ok {
    background: var(--ct-ok);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--ct-ok) 20%, transparent);
}

.ct-shijian-dian.is-bad {
    background: var(--ct-bad);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--ct-bad) 20%, transparent);
}

.ct-shijian-xian {
    flex: 1;
    width: 2px;
    background: var(--ct-border);
    margin: 6px 0;
}

.ct-shijian-xiang:last-child .ct-shijian-xian {
    display: none;
}

.ct-shijian-neirong {
    flex: 1;
    min-width: 0;
    padding-bottom: 18px;
}

.ct-shijian-toubu {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.ct-shijian-biaoti {
    font-size: 15px;
    font-weight: 650;
}

.ct-shijian-shuju {
    margin-top: 8px;
    padding: 10px 12px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--ct-bg-soft) 70%, transparent);
    border: 1px dashed var(--ct-border-strong);
    font-size: 13px;
    line-height: 1.75;
    color: var(--ct-text-2);
}

.ct-shijian-shuju b {
    color: var(--ct-text);
    font-weight: 600;
}

.ct-fenge {
    margin: 0 8px;
    opacity: 0.5;
}
</style>
