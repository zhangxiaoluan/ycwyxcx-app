<template>
  <view class="survey-page">
    <!-- 加载中 -->
    <view class="loading-box" v-if="loading">
      <u-loading-icon size="36" color="#3b5598"></u-loading-icon>
      <text class="loading-text">加载中...</text>
    </view>

    <template v-else-if="survey">
      <!-- 头部信息 -->
      <view class="survey-header">
        <view class="title-row">
          <text class="survey-title">{{ survey.title }}</text>
          <text class="status-tag" :class="statusTagClass">{{ statusTagText }}</text>
        </view>
        <text class="survey-desc" v-if="survey.description">{{ survey.description }}</text>
        <view class="survey-meta">
          <text v-if="survey.publisherName">发布：{{ survey.publisherName }}</text>
          <text v-if="survey.endTime">截止：{{ survey.endTime }}</text>
        </view>
        <view class="anon-tip" v-if="survey.anonymous === 1">
          <u-icon name="lock" size="14" color="#7b8494"></u-icon>
          <text>本问卷匿名填写，不会展示您的姓名和手机号</text>
        </view>
      </view>

      <!-- 状态提示条 -->
      <view class="banner-tip" v-if="bannerTip">
        <u-icon name="info-circle" size="16" color="#3b5598"></u-icon>
        <text>{{ bannerTip }}</text>
      </view>

      <!-- 题目列表 -->
      <view class="question-card" v-for="(q, qi) in questions" :key="q.id">
        <view class="q-title-row">
          <text class="q-index">{{ qi + 1 }}.</text>
          <text class="q-title">{{ q.title }}</text>
          <text class="q-required" v-if="q.required === 1">*</text>
          <text class="q-type">{{ q.questionType === 1 ? '单选' : q.questionType === 2 ? '多选' : '填空' }}</text>
        </view>

        <!-- 单选 -->
        <view v-if="q.questionType === 1" class="option-list">
          <view
            class="option-item"
            :class="{ checked: isChecked(q.id, oi), disabled: !canAnswer }"
            v-for="(opt, oi) in q.options"
            :key="oi"
            @click="selectSingle(q.id, oi)"
          >
            <view class="radio-circle" :class="{ checked: isChecked(q.id, oi) }">
              <view class="radio-inner" v-if="isChecked(q.id, oi)"></view>
            </view>
            <text class="option-text">{{ opt }}</text>
          </view>
          <view class="empty-options" v-if="!q.options.length">该题暂无选项</view>
        </view>

        <!-- 多选 -->
        <view v-else-if="q.questionType === 2" class="option-list">
          <view
            class="option-item"
            :class="{ checked: isChecked(q.id, oi), disabled: !canAnswer }"
            v-for="(opt, oi) in q.options"
            :key="oi"
            @click="toggleMultiple(q.id, oi)"
          >
            <view class="check-square" :class="{ checked: isChecked(q.id, oi) }">
              <u-icon v-if="isChecked(q.id, oi)" name="checkmark" size="12" color="#fff"></u-icon>
            </view>
            <text class="option-text">{{ opt }}</text>
          </view>
          <view class="empty-options" v-if="!q.options.length">该题暂无选项</view>
        </view>

        <!-- 填空 -->
        <view v-else class="text-answer">
          <textarea
            class="q-textarea"
            v-model="answers[String(q.id)].textAnswer"
            :disabled="!canAnswer"
            placeholder="请输入您的回答"
            maxlength="1000"
          ></textarea>
          <text class="char-count">{{ (answers[String(q.id)].textAnswer || '').length }}/1000</text>
        </view>
      </view>

      <!-- 提交按钮 -->
      <view class="submit-area" v-if="canAnswer">
        <button class="submit-btn" :disabled="submitting" @click="handleSubmit">
          {{ submitting ? '提交中...' : '提交问卷' }}
        </button>
      </view>
      <view class="submit-area" v-else>
        <button class="submit-btn disabled" disabled>{{ submittedBtnText }}</button>
      </view>
    </template>

    <view class="empty-box" v-else>
      <text class="empty-text">问卷不存在或加载失败</text>
      <view class="back-btn" @click="goBack">返回</view>
    </view>
  </view>
</template>

<script>
import { getSurveyDetail, submitSurvey } from '@/api/list/survey'

export default {
  data() {
    return {
      surveyId: '',
      loading: true,
      submitting: false,
      survey: null,
      questions: [],
      answers: {}
    }
  },
  computed: {
    isEnded() {
      if (!this.survey) return false
      if (this.survey.status !== 1) return true
      if (!this.survey.endTime) return false
      return new Date(String(this.survey.endTime).replace(/-/g, '/')).getTime() < Date.now()
    },
    isNotStarted() {
      if (!this.survey || !this.survey.startTime) return false
      return new Date(String(this.survey.startTime).replace(/-/g, '/')).getTime() > Date.now()
    },
    canAnswer() {
      return !!this.survey && this.survey.status === 1 && !this.survey.submitted && !this.isEnded && !this.isNotStarted
    },
    statusTagText() {
      if (!this.survey) return ''
      if (this.survey.submitted) return '已填写'
      if (this.isEnded) return '已结束'
      if (this.isNotStarted) return '未开始'
      return '进行中'
    },
    statusTagClass() {
      if (!this.survey) return ''
      if (this.survey.submitted) return 'tag-green'
      if (this.isEnded) return 'tag-gray'
      if (this.isNotStarted) return 'tag-orange'
      return 'tag-blue'
    },
    bannerTip() {
      if (!this.survey) return ''
      if (this.survey.submitted) return '您已填写过该问卷，无需重复提交'
      if (this.isEnded) return '该问卷已结束，无法继续填写'
      if (this.isNotStarted) return `问卷将于 ${this.survey.startTime} 开始`
      return ''
    },
    submittedBtnText() {
      if (this.survey && this.survey.submitted) return '已提交'
      if (this.isNotStarted) return '尚未开始'
      return '问卷已结束'
    }
  },
  onLoad(options) {
    // 登录拦截：游客直接引导去登录
    if (!uni.getStorageSync('token')) {
      uni.showToast({ title: '请先登录后填写问卷', icon: 'none' })
      setTimeout(() => {
        uni.redirectTo({ url: '/pages/login/login' })
      }, 600)
      return
    }
    this.surveyId = options && options.id ? options.id : ''
    if (!this.surveyId) {
      uni.showToast({ title: '缺少问卷参数', icon: 'none' })
      this.loading = false
      return
    }
    this.loadDetail()
  },
  methods: {
    loadDetail() {
      this.loading = true
      getSurveyDetail(this.surveyId).then(res => {
        this.survey = res || null
        const list = (res && Array.isArray(res.questions)) ? res.questions : []
        this.questions = list.map(q => {
          let opts = q.options
          if (typeof opts === 'string') {
            try {
              const parsed = JSON.parse(opts)
              opts = Array.isArray(parsed) ? parsed.map(o => (o && typeof o === 'object' ? o.label : String(o))) : []
            } catch (e) {
              opts = []
            }
          }
          const qid = String(q.id)
          this.$set(this.answers, qid, { optionIndexes: [], textAnswer: '' })
          return {
            id: qid,
            title: q.title,
            questionType: Number(q.questionType),
            required: Number(q.required),
            options: Array.isArray(opts) ? opts : []
          }
        })
      }).catch(() => {
        this.survey = null
      }).finally(() => {
        this.loading = false
      })
    },

    isChecked(questionId, optionIndex) {
      const item = this.answers[String(questionId)]
      return !!item && item.optionIndexes.indexOf(optionIndex) !== -1
    },

    selectSingle(questionId, optionIndex) {
      if (!this.canAnswer) return
      this.answers[String(questionId)].optionIndexes = [optionIndex]
    },

    toggleMultiple(questionId, optionIndex) {
      if (!this.canAnswer) return
      const arr = this.answers[String(questionId)].optionIndexes
      const idx = arr.indexOf(optionIndex)
      if (idx !== -1) {
        arr.splice(idx, 1)
      } else {
        arr.push(optionIndex)
      }
    },

    handleSubmit() {
      if (!this.canAnswer || this.submitting) return

      const payload = []
      for (let i = 0; i < this.questions.length; i++) {
        const q = this.questions[i]
        const ans = this.answers[q.id]
        const hasChoice = ans.optionIndexes.length > 0
        const text = (ans.textAnswer || '').trim()
        const hasText = text.length > 0

        if (q.required === 1) {
          if ((q.questionType === 1 || q.questionType === 2) && !hasChoice) {
            uni.showToast({ title: `第 ${i + 1} 题请选择答案`, icon: 'none' })
            return
          }
          if (q.questionType === 3 && !hasText) {
            uni.showToast({ title: `第 ${i + 1} 题请填写内容`, icon: 'none' })
            return
          }
        }

        // 选答题未作答则不提交该题
        if (!hasChoice && !hasText) continue

        payload.push({
          questionId: q.id,
          optionIndexes: (q.questionType === 1 || q.questionType === 2) ? ans.optionIndexes : [],
          textAnswer: q.questionType === 3 ? text : ''
        })
      }

      if (!payload.length) {
        uni.showToast({ title: '请至少回答一道题目', icon: 'none' })
        return
      }

      this.submitting = true
      submitSurvey(this.surveyId, payload).then(() => {
        uni.showToast({ title: '提交成功，感谢您的参与', icon: 'none' })
        setTimeout(() => {
          uni.navigateBack({
            fail: () => uni.switchTab({ url: '/pages/index/index' })
          })
        }, 1000)
      }).catch(() => {
        // 提交失败（如已填写/已结束）时刷新一次状态
        this.loadDetail()
      }).finally(() => {
        this.submitting = false
      })
    },

    goBack() {
      uni.navigateBack({
        fail: () => uni.switchTab({ url: '/pages/index/index' })
      })
    }
  }
}
</script>

<style lang="scss">
.survey-page {
  min-height: 100vh;
  background: #f4f6f9;
  padding: 24rpx 24rpx calc(40rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;

  .loading-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 120rpx 0;

    .loading-text {
      margin-top: 16rpx;
      font-size: 26rpx;
      color: #999;
    }
  }

  .survey-header {
    background: #ffffff;
    border-radius: 20rpx;
    padding: 28rpx;
    margin-bottom: 20rpx;

    .title-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16rpx;

      .survey-title {
        flex: 1;
        font-size: 34rpx;
        font-weight: 700;
        color: #263243;
        line-height: 1.4;
      }

      .status-tag {
        flex-shrink: 0;
        font-size: 22rpx;
        padding: 6rpx 16rpx;
        border-radius: 20rpx;

        &.tag-blue {
          background: rgba(59, 85, 152, 0.1);
          color: #3b5598;
        }
        &.tag-green {
          background: rgba(7, 193, 96, 0.12);
          color: #07c160;
        }
        &.tag-gray {
          background: #f0f1f3;
          color: #8a94a6;
        }
        &.tag-orange {
          background: rgba(255, 143, 63, 0.12);
          color: #f08729;
        }
      }
    }

    .survey-desc {
      display: block;
      margin-top: 16rpx;
      font-size: 26rpx;
      color: #5b6575;
      line-height: 1.6;
    }

    .survey-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 20rpx;
      margin-top: 16rpx;
      font-size: 22rpx;
      color: #8a94a6;
    }

    .anon-tip {
      display: flex;
      align-items: center;
      gap: 8rpx;
      margin-top: 16rpx;
      padding: 12rpx 16rpx;
      background: #f6f8fb;
      border-radius: 12rpx;
      font-size: 22rpx;
      color: #7b8494;
    }
  }

  .banner-tip {
    display: flex;
    align-items: center;
    gap: 10rpx;
    margin-bottom: 20rpx;
    padding: 18rpx 24rpx;
    background: #eaf0fb;
    border-radius: 16rpx;
    font-size: 25rpx;
    color: #3b5598;
  }

  .question-card {
    background: #ffffff;
    border-radius: 20rpx;
    padding: 28rpx;
    margin-bottom: 20rpx;

    .q-title-row {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      margin-bottom: 20rpx;
      line-height: 1.5;

      .q-index {
        font-size: 28rpx;
        font-weight: 700;
        color: #3b5598;
        margin-right: 8rpx;
      }

      .q-title {
        font-size: 28rpx;
        font-weight: 600;
        color: #263243;
      }

      .q-required {
        margin-left: 6rpx;
        color: #f5222d;
        font-size: 28rpx;
      }

      .q-type {
        margin-left: 12rpx;
        font-size: 20rpx;
        color: #8a94a6;
      }
    }

    .option-list {
      .option-item {
        display: flex;
        align-items: center;
        padding: 18rpx 20rpx;
        margin-bottom: 12rpx;
        background: #f6f8fb;
        border: 2rpx solid transparent;
        border-radius: 14rpx;

        &.checked {
          background: rgba(59, 85, 152, 0.06);
          border-color: rgba(59, 85, 152, 0.45);
        }

        &.disabled {
          opacity: 0.65;
        }

        .radio-circle {
          width: 34rpx;
          height: 34rpx;
          border-radius: 50%;
          border: 2rpx solid #c3cad6;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 16rpx;
          flex-shrink: 0;
          background: #fff;

          &.checked {
            border-color: #3b5598;
          }

          .radio-inner {
            width: 18rpx;
            height: 18rpx;
            border-radius: 50%;
            background: #3b5598;
          }
        }

        .check-square {
          width: 34rpx;
          height: 34rpx;
          border-radius: 8rpx;
          border: 2rpx solid #c3cad6;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 16rpx;
          flex-shrink: 0;
          background: #fff;

          &.checked {
            background: #3b5598;
            border-color: #3b5598;
          }
        }

        .option-text {
          flex: 1;
          font-size: 27rpx;
          color: #3d4757;
          line-height: 1.45;
        }
      }

      .empty-options {
        font-size: 24rpx;
        color: #999;
      }
    }

    .text-answer {
      position: relative;

      .q-textarea {
        width: 100%;
        min-height: 180rpx;
        box-sizing: border-box;
        padding: 18rpx 20rpx 44rpx;
        background: #f6f8fb;
        border-radius: 14rpx;
        font-size: 27rpx;
        color: #263243;
      }

      .char-count {
        position: absolute;
        right: 18rpx;
        bottom: 12rpx;
        font-size: 20rpx;
        color: #a0a8b5;
      }
    }
  }

  .submit-area {
    margin-top: 30rpx;

    .submit-btn {
      height: 88rpx;
      line-height: 88rpx;
      border-radius: 44rpx;
      background: linear-gradient(135deg, #3b5598, #5a7bcd);
      color: #ffffff;
      font-size: 30rpx;
      font-weight: 600;

      &::after {
        border: none;
      }

      &.disabled {
        background: #dde2ea;
        color: #8a94a6;
      }
    }
  }

  .empty-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 120rpx 0;

    .empty-text {
      font-size: 26rpx;
      color: #999;
    }

    .back-btn {
      margin-top: 30rpx;
      padding: 14rpx 50rpx;
      border-radius: 32rpx;
      background: #3b5598;
      color: #fff;
      font-size: 26rpx;
    }
  }
}
</style>
