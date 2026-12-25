/**
 * RequirementAnalysisCard — 需求分析确认卡
 *
 * 展示需求分析结果与确认问题，支持选项回答与跳过。
 */

<script setup lang="ts">
import { useApformText } from '../../../scope/messages'

import { ElProgress, ElTag } from 'element-plus'
import { computed } from 'vue'
import { AppIcon } from '../../AppIcon'
import type { RequirementAnalysis } from './types'

const apformText = useApformText()

const props = withDefaults(
  defineProps<{
    analysis: RequirementAnalysis
    /** 已收集的部分答案（渐进式） */
    partialAnswers?: Record<string, string>
    /** 当前待回答的问题 id */
    nextQuestionId?: string | null
    /** 是否正在等待用户确认 */
    waitingConfirmation?: boolean
  }>(),
  {
    waitingConfirmation: true,
    partialAnswers: () => ({}),
    nextQuestionId: null,
  },
)

const emit = defineEmits<{
  /** 单条答案（选项或输入框提交） */
  answer: [questionId: string, value: string]
  skip: []
}>()

const mergedAnswers = computed(() => ({ ...props.partialAnswers }))

// 复杂度标签
const complexityLabel = computed(() => {
  const map: Record<string, string> = {
    simple: apformText('ui.simple'),
    medium: apformText('ui.moderate'),
    complex: apformText('ui.complex'),
  }
  return map[props.analysis.complexity] || props.analysis.complexity
})

// 完整性颜色
const completenessColor = computed(() => {
  const score = props.analysis.completeness.score
  if (score >= 80) return 'success'
  if (score >= 60) return 'warning'
  return 'danger'
})

// 是否所有必填问题都已回答
const allRequiredAnswered = computed(() =>
  props.analysis.confirmQuestions
    .filter((q) => q.required)
    .every((q) => mergedAnswers.value[q.id]?.trim()),
)

function handleSkip() {
  emit('skip')
}

function selectOption(questionId: string, option: string) {
  if (!props.waitingConfirmation) return
  emit('answer', questionId, option)
}

function isAnswered(questionId: string): boolean {
  return Boolean(mergedAnswers.value[questionId]?.trim())
}

function isCurrentQuestion(questionId: string): boolean {
  return props.waitingConfirmation && props.nextQuestionId === questionId
}
</script>

<template>
  <div :class="$style.card">
    <!-- 分析结果概览 -->
    <div :class="$style.summary">
      <div :class="$style.summaryHeader">
        <AppIcon name="data-board" :size="16" />
        <span :class="$style.summaryTitle">{{ apformText('ui.analysisResult') }}</span>
      </div>

      <div :class="$style.summaryGrid">
        <div :class="$style.summaryItem">
          <span :class="$style.summaryLabel">{{ apformText('ui.intent') }}</span>
          <span :class="$style.summaryValue">{{ analysis.intent }}</span>
        </div>
        <div :class="$style.summaryItem">
          <span :class="$style.summaryLabel">{{ apformText('ui.type') }}</span>
          <span :class="$style.summaryValue">{{ analysis.type }}</span>
        </div>
        <div :class="$style.summaryItem">
          <span :class="$style.summaryLabel">{{ apformText('ui.complexity') }}</span>
          <el-tag :type="analysis.complexity === 'complex' ? 'danger' : analysis.complexity === 'medium' ? 'warning' : 'success'" size="small">
            {{ complexityLabel }}
          </el-tag>
        </div>
        <div :class="$style.summaryItem">
          <span :class="$style.summaryLabel">{{ apformText('ui.completeness') }}</span>
          <el-progress
            :percentage="analysis.completeness.score"
            :color="completenessColor === 'success' ? '#67c23a' : completenessColor === 'warning' ? '#e6a23c' : '#f56c6c'"
            :stroke-width="8"
            :show-text="false"
            style="width: 80px;"
          />
          <span :class="$style.summaryValue">{{ analysis.completeness.score }}%</span>
        </div>
      </div>

      <!-- 缺失信息 -->
      <div v-if="analysis.completeness.missing.length > 0" :class="$style.missingSection">
        <div :class="$style.missingTitle">
          <AppIcon name="warning" :size="14" />
          <span>{{ apformText('ui.missingInfo') }}</span>
        </div>
        <ul :class="$style.missingList">
          <li v-for="(item, idx) in analysis.completeness.missing" :key="idx">
            {{ item }}
          </li>
        </ul>
      </div>

      <!-- 假设 -->
      <div v-if="analysis.completeness.assumptions.length > 0" :class="$style.assumptionsSection">
        <div :class="$style.assumptionsTitle">
          <AppIcon name="info-filled" :size="14" />
          <span>{{ apformText('ui.aiAssumptions') }}</span>
        </div>
        <ul :class="$style.assumptionsList">
          <li v-for="(item, idx) in analysis.completeness.assumptions" :key="idx">
            {{ item }}
          </li>
        </ul>
      </div>
    </div>

    <!-- 建议的任务链 -->
    <div v-if="analysis.suggestedChain.length > 0" :class="$style.chainSection">
      <div :class="$style.chainTitle">
        <AppIcon name="list" :size="14" />
        <span>{{ apformText('ui.executionPlan') }}</span>
      </div>
      <div :class="$style.chainList">
        <div v-for="(step, idx) in analysis.suggestedChain" :key="idx" :class="$style.chainItem">
          <div :class="$style.chainStep">{{ idx + 1 }}</div>
          <div :class="$style.chainContent">
            <div :class="$style.chainAgent">{{ step.agent }}</div>
            <div :class="$style.chainDesc">{{ step.description }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 确认问题 -->
    <div v-if="analysis.confirmQuestions.length > 0" :class="$style.questionsSection">
      <div :class="$style.questionsTitle">
        <AppIcon name="question-filled" :size="14" />
        <span>{{ apformText('ui.confirmInformation') }}</span>
        <span v-if="waitingConfirmation && !allRequiredAnswered" :class="$style.progressHint">
          {{ apformText('ui.replyRequired') }}
        </span>
        <span v-else-if="waitingConfirmation && allRequiredAnswered" :class="$style.progressHint">
          {{ apformText('ui.requiredComplete') }}
        </span>
      </div>

      <div :class="$style.questionsList">
        <div
          v-for="q in analysis.confirmQuestions"
          :key="q.id"
          :class="[
            $style.questionItem,
            isCurrentQuestion(q.id) && $style.questionItemActive,
            isAnswered(q.id) && $style.questionItemDone,
          ]"
        >
          <div :class="$style.questionText">
            <AppIcon v-if="isAnswered(q.id)" name="circle-check" :size="14" :class="$style.answeredIcon" />
            {{ q.question }}
            <span v-if="q.required" :class="$style.required">*</span>
          </div>

          <div v-if="isAnswered(q.id)" :class="$style.answeredValue">
            {{ mergedAnswers[q.id] }}
          </div>

          <!-- 选项（有序列表） -->
          <div v-else-if="q.options && q.options.length > 0" :class="$style.optionsList">
            <div
              v-for="(opt, idx) in q.options"
              :key="opt"
              :class="[$style.optionItem, { [$style.optionDisabled]: !waitingConfirmation }]"
              @click="waitingConfirmation && selectOption(q.id, opt)"
            >
              <span :class="$style.optionIndex">{{ idx + 1 }}</span>
              <span :class="$style.optionText">{{ opt }}</span>
            </div>
          </div>

          <!-- 自由输入类问题：引导使用底部输入框 -->
          <div v-else-if="isCurrentQuestion(q.id)" :class="$style.inputHint">
            {{ apformText('ui.replyBelow') }}
          </div>
        </div>
      </div>
    </div>

    <!-- 跳过 -->
    <div v-if="waitingConfirmation" :class="$style.actions">
      <button type="button" :class="$style.skipLink" @click="handleSkip">
        {{ apformText('ui.skipAndRun') }}
      </button>
    </div>
  </div>
</template>

<style module src="./RequirementAnalysisCard.module.scss" />
