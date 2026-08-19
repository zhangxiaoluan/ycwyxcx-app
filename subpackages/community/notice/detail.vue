<template>
  <view class="detail-page">
    <view v-if="notice" class="detail-card">
      <view class="detail-header">
        <view class="notice-type" :class="priorityClass">
          <u-icon :name="priorityIcon" size="16" color="#fff"></u-icon>
          <text>{{ priorityText }}</text>
        </view>
        <text class="detail-time">{{ notice.publishTime }}</text>
      </view>

      <view class="detail-title">{{ notice.title }}</view>

      <rich-text class="detail-content" :nodes="richNodes"></rich-text>

      <view class="detail-footer">
        <text class="publisher">发布人：{{ notice.publisherName || '-' }}</text>
        <text class="category" v-if="notice.categoryName">{{ notice.categoryName }}</text>
      </view>
    </view>

    <view v-else class="empty-state">
      <text class="empty-text">公告不存在或已下线</text>
    </view>
  </view>
</template>

<script>
import { noticeDetail } from '@/api/list/notice';

export default {
  data() {
    return {
      id: null,
      notice: null
    }
  },
  computed: {
    priorityClass() {
      const p = this.notice && this.notice.priority
      if (p === 2) return 'priority-urgent'
      if (p === 1) return 'priority-important'
      return 'priority-normal'
    },
    priorityIcon() {
      const p = this.notice && this.notice.priority
      if (p === 2) return 'warning'
      if (p === 1) return 'error-circle'
      return 'info-circle'
    },
    priorityText() {
      const p = this.notice && this.notice.priority
      if (p === 2) return '紧急'
      if (p === 1) return '重要'
      return '普通'
    },
    richNodes() {
      const html = this.notice && this.notice.content
      if (!html) return ''
      return String(html)
        .replace(/<img/gi, '<img style="max-width:100%;height:auto;display:block;"')
        .replace(/<video/gi, '<video style="max-width:100%;"')
    }
  },
  onLoad(options) {
    this.id = options && options.id
    if (this.id) {
      this.loadDetail()
    }
  },
  methods: {
    async loadDetail() {
      try {
        const res = await noticeDetail(this.id)
        this.notice = res && res.id ? res : null
      } catch (error) {
        console.error('load notice detail failed', error)
        this.notice = null
      }
    }
  }
}
</script>

<style lang="scss">
.detail-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 24rpx;

  .detail-card {
    background: #fff;
    border-radius: 16rpx;
    padding: 30rpx;

    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24rpx;
      padding-bottom: 20rpx;
      border-bottom: 1rpx solid #f0f0f0;

      .notice-type {
        display: flex;
        align-items: center;
        padding: 6rpx 12rpx;
        border-radius: 12rpx;
        font-size: 22rpx;
        color: #fff;

        text {
          margin-left: 6rpx;
        }

        &.priority-normal {
          background: #909399;
        }

        &.priority-important {
          background: #e6a23c;
        }

        &.priority-urgent {
          background: #f5222d;
        }
      }

      .detail-time {
        font-size: 22rpx;
        color: #999;
      }
    }

    .detail-title {
      font-size: 34rpx;
      font-weight: 600;
      color: #333;
      line-height: 1.5;
      margin-bottom: 24rpx;
    }

    .detail-content {
      font-size: 26rpx;
      color: #333;
      line-height: 1.8;
    }

    .detail-footer {
      margin-top: 30rpx;
      padding-top: 20rpx;
      border-top: 1rpx solid #f0f0f0;
      display: flex;
      justify-content: space-between;

      .publisher,
      .category {
        font-size: 22rpx;
        color: #999;
      }
    }
  }

  .empty-state {
    padding: 120rpx 30rpx;
    text-align: center;

    .empty-text {
      font-size: 26rpx;
      color: #999;
    }
  }
}
</style>