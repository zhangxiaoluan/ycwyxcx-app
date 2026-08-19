<template>
  <view class="post-detail-page">
    <view class="loading" v-if="loading">
      <u-loading-icon size="40" color="#3b5598"></u-loading-icon>
      <text class="loading-text">加载中...</text>
    </view>

    <view class="content" v-else-if="post">
      <!-- 用户信息 -->
      <view class="post-header">
        <image
          class="user-avatar"
          :src="post.userAvatar || '/static/image/default-avatar.png'"
          mode="aspectFill"
        ></image>
        <view class="user-meta">
          <text class="user-name">{{ post.userName }}</text>
          <text class="post-time">{{ formatTime(post.createdAt) }}</text>
        </view>
        <view class="post-status" :class="'status-' + post.status">
          {{ getStatusText(post.status) }}
        </view>
      </view>

      <!-- 动态内容 -->
      <view class="post-content">
        <text class="post-title" v-if="post.title">{{ post.title }}</text>
        <rich-text :nodes="formatContent(post.content)" class="post-text"></rich-text>
      </view>

      <!-- 媒体内容 -->
      <view class="media-section" v-if="post.mediaList && post.mediaList.length > 0">
        <!-- 图片网格 -->
        <view class="image-grid" v-if="post.mediaList[0].type === 1">
          <view
            class="image-item"
            :class="imageGridClass"
            v-for="(media, index) in post.mediaList.slice(0, 9)"
            :key="media.id"
            @click="previewImage(index)"
          >
            <image :src="media.url" mode="aspectFill" class="media-image"></image>
          </view>
        </view>
        <!-- 视频 -->
        <view class="video-item" v-else-if="post.mediaList[0].type === 2">
          <image
            :src="post.mediaList[0].thumbnail || post.mediaList[0].url"
            mode="aspectFill"
            class="video-thumbnail"
          ></image>
          <view class="video-play-btn">
            <u-icon name="play-circle-fill" size="60" color="rgba(255,255,255,0.8)"></u-icon>
          </view>
        </view>
      </view>

      <!-- 互动统计 -->
      <view class="interaction-section">
        <view class="interaction-item" @click="toggleLike">
          <u-icon :name="post.isLiked ? 'heart-fill' : 'heart'" :color="post.isLiked ? '#ff4d4f' : '#999'" size="20"></u-icon>
          <text class="interaction-text" :class="{ liked: post.isLiked }">{{ post.likes || 0 }}</text>
        </view>
        <view class="interaction-item">
          <u-icon name="chat" size="20" color="#999"></u-icon>
          <text class="interaction-text">{{ post.commentsCount || 0 }}</text>
        </view>
      </view>
    </view>

    <view class="error" v-else-if="error">
      <u-icon name="error-circle" size="60" color="#ccc"></u-icon>
      <text class="error-text">{{ error }}</text>
      <button class="retry-btn" @click="loadPost">重试</button>
    </view>
  </view>
</template>

<script>
import { getPostDetail, likePost, unlikePost } from '@/api/list/activity-list.js'

export default {
  data() {
    return {
      postId: null,
      post: null,
      loading: false,
      error: null
    }
  },
  computed: {
    imageGridClass() {
      const count = (this.post && this.post.mediaList) ? this.post.mediaList.length : 0
      if (count === 1) return 'grid-single'
      if (count === 2) return 'grid-double'
      if (count <= 4) return 'grid-four'
      return 'grid-nine'
    }
  },
  onLoad(options) {
    if (options.id) {
      this.postId = options.id
      this.loadPost()
    } else {
      this.error = '动态ID不存在'
    }
  },
  methods: {
    async loadPost() {
      if (!this.postId) return

      this.loading = true
      this.error = null

      try {
        const response = await getPostDetail(this.postId)
        this.post = response
      } catch (err) {
        console.error('获取动态详情失败:', err)
        this.error = '获取动态详情失败，请稍后重试'
      } finally {
        this.loading = false
      }
    },

    async toggleLike() {
      if (!this.post) return

      try {
        if (this.post.isLiked) {
          await unlikePost(this.post.id)
          this.post.likes = Math.max(0, (this.post.likes || 0) - 1)
        } else {
          await likePost(this.post.id)
          this.post.likes = (this.post.likes || 0) + 1
        }
        this.post.isLiked = !this.post.isLiked
      } catch (error) {
        console.error('操作失败:', error)
        uni.showToast({ title: '操作失败', icon: 'none' })
      }
    },

    previewImage(index) {
      const images = (this.post.mediaList || [])
        .filter(media => media.type === 1)
        .map(media => media.url)

      if (images.length > 0) {
        uni.previewImage({
          urls: images,
          current: index
        })
      }
    },

    getStatusText(status) {
      const statusMap = {
        0: '待审核',
        1: '已通过',
        2: '已拒绝'
      }
      return statusMap[status] || '已通过'
    },

    formatTime(time) {
      if (!time) return ''

      const now = new Date()
      const postTime = new Date(time)
      const diff = now - postTime

      const minute = 60 * 1000
      const hour = 60 * minute
      const day = 24 * hour

      if (diff < minute) return '刚刚'
      if (diff < hour) return `${Math.floor(diff / minute)}分钟前`
      if (diff < day) return `${Math.floor(diff / hour)}小时前`
      if (diff < 7 * day) return `${Math.floor(diff / day)}天前`
      return postTime.toLocaleDateString('zh-CN')
    },

    formatContent(content) {
      if (!content) return ''
      return content.replace(/\n/g, '<br>')
    }
  }
}
</script>

<style lang="scss" scoped>
.post-detail-page {
  min-height: 100vh;
  background-color: #f5f5f5;

  .loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 200rpx 0;

    .loading-text {
      margin-top: 30rpx;
      font-size: 28rpx;
      color: #999;
    }
  }

  .content {
    background: white;
    padding: 30rpx;
    margin-bottom: 20rpx;

    .post-header {
      display: flex;
      align-items: center;
      margin-bottom: 25rpx;

      .user-avatar {
        width: 80rpx;
        height: 80rpx;
        border-radius: 50%;
        margin-right: 20rpx;
        background: #f0f0f0;
      }

      .user-meta {
        flex: 1;

        .user-name {
          display: block;
          font-size: 30rpx;
          font-weight: 600;
          color: #333;
        }

        .post-time {
          display: block;
          font-size: 24rpx;
          color: #999;
          margin-top: 6rpx;
        }
      }

      .post-status {
        padding: 8rpx 16rpx;
        border-radius: 20rpx;
        font-size: 22rpx;
        color: white;

        &.status-0 {
          background-color: #ff9500;
        }

        &.status-1 {
          background-color: #07c160;
        }

        &.status-2 {
          background-color: #ff4d4f;
        }
      }
    }

    .post-content {
      margin-bottom: 25rpx;

      .post-title {
        display: block;
        font-size: 34rpx;
        font-weight: 600;
        color: #333;
        margin-bottom: 16rpx;
        line-height: 1.4;
      }

      .post-text {
        font-size: 30rpx;
        color: #333;
        line-height: 1.8;
      }
    }

    .media-section {
      margin-bottom: 25rpx;

      .image-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 10rpx;

        .image-item {
          border-radius: 12rpx;
          overflow: hidden;

          &.grid-single {
            width: 100%;
            height: 400rpx;
          }

          &.grid-double,
          &.grid-four {
            width: calc(50% - 5rpx);
            height: 240rpx;
          }

          &.grid-nine {
            width: calc(33.33% - 7rpx);
            height: 180rpx;
          }

          .media-image {
            width: 100%;
            height: 100%;
          }
        }
      }

      .video-item {
        position: relative;
        border-radius: 12rpx;
        overflow: hidden;
        height: 400rpx;

        .video-thumbnail {
          width: 100%;
          height: 100%;
        }

        .video-play-btn {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        }
      }
    }

    .interaction-section {
      display: flex;
      align-items: center;
      border-top: 1rpx solid #f0f0f0;
      padding-top: 25rpx;

      .interaction-item {
        display: flex;
        align-items: center;
        margin-right: 50rpx;

        .interaction-text {
          font-size: 26rpx;
          color: #999;
          margin-left: 8rpx;

          &.liked {
            color: #ff4d4f;
          }
        }
      }
    }
  }

  .error {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 200rpx 0;

    .error-text {
      margin: 30rpx 0;
      font-size: 28rpx;
      color: #999;
    }

    .retry-btn {
      background: #3b5598;
      color: #ffffff;
      border: none;
      border-radius: 20rpx;
      padding: 0 40rpx;
      font-size: 28rpx;
    }
  }
}
</style>
