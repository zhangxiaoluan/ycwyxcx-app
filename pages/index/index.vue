<template>
  <view class="home-page" :style="{ paddingTop: statusBarHeight + navBarHeight + 'px' }">

    <!-- 页面加载中 -->
    <view class="page-loading" v-if="isLoading && banners.length === 0 && notices.length === 0 && activities.length === 0">
      <u-loading-icon size="36" color="#3b5598"></u-loading-icon>
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 顶部状态卡 -->
    <view class="status-card">
      <view class="status-header">
        <view class="welcome-section">
          <text class="welcome-text">欢迎回家，</text>
          <text class="location-text">{{ summary.currentLocation }}</text>
        </view>
        <view class="notification-btn" @click="goToNotifications">
          <u-icon name="bell" size="20" color="#333"></u-icon>
          <view class="notification-badge" v-if="summary.unreadNoticeCount > 0"></view>
        </view>
      </view>
      <view class="status-stats">
        <view class="stat-item payment" @click="goToPayments">
          <text class="stat-value" :class="{ 'active': summary.paymentStatus.pending }">
            {{ summary.paymentStatus.pending ? '¥' + summary.paymentStatus.amount : '已缴清' }}
          </text>
          <text class="stat-label">待缴费</text>
        </view>
        <view class="stat-item repair" @click="goToRepairs">
          <text class="stat-value" :class="{ 'active': summary.repairStats.pending > 0 }">
            {{ summary.repairStats.pending + summary.repairStats.processing }}
          </text>
          <text class="stat-label">报修中</text>
        </view>
        <view class="stat-item notice" @click="goToNotices">
          <text class="stat-value" :class="{ 'active': summary.unreadNoticeCount > 0 }">
            {{ summary.unreadNoticeCount }}
          </text>
          <text class="stat-label">未读通知</text>
        </view>
      </view>
    </view>

    <!-- 签到与积分 -->
    <view class="points-card" v-if="isLoggedIn">
      <view class="points-main">
        <view class="points-icon">
          <u-icon name="calendar" size="28" color="#fff"></u-icon>
        </view>
        <view class="points-info">
          <text class="points-title">{{ signStatus.todaySigned ? '今日已签到' : '今日待签到' }}</text>
          <text class="points-desc">
            本月{{ signStatus.monthSignDays || 0 }}天 · 连续{{ signStatus.continuousSignDays || 0 }}天
          </text>
        </view>
      </view>
      <view class="points-right">
        <view class="points-value">
          <text class="points-number">{{ pointsInfo.totalPoints || 0 }}</text>
          <text class="points-unit">积分</text>
        </view>
        <button class="sign-button" :class="{ signed: signStatus.todaySigned }" :disabled="signStatus.todaySigned || isSigning" @click="handleSign">
          {{ signStatus.todaySigned ? '已签到' : '签到' }}
        </button>
      </view>
    </view>
    <!-- 轮播图 -->
    <view class="banner-section" v-if="banners.length > 0">
      <swiper
        class="banner-swiper"
        :autoplay="true"
        :interval="4000"
        :circular="true"
        :duration="500"
        indicator-dots
        indicator-color="rgba(255,255,255,0.5)"
        indicator-active-color="#3b5598"
        @change="onBannerChange"
      >
        <swiper-item v-for="(banner, index) in banners" :key="index">
          <view class="banner-item" @click="onBannerClick(banner)">
            <image :src="banner.imageUrl" mode="aspectFill" class="banner-image" :class="{ 'loading': !imageLoaded[index] }" @load="onImageLoad(index)"></image>
            <view class="banner-content">
              <text class="banner-title">{{ banner.title }}</text>
              <text class="banner-desc">{{ banner.publishTime }}</text>
            </view>
          </view>
        </swiper-item>
      </swiper>
    </view>

    <!-- 进行中的问卷（有进行中问卷时自动展示，结束后自动消失） -->
    <view class="survey-section" v-if="surveys.length > 0">
      <view class="section-header">
        <view class="section-title-wrap">
          <u-icon name="edit-pen" size="18" color="#3b5598"></u-icon>
          <text class="section-title">问卷调查</text>
        </view>
        <text class="survey-count" v-if="surveys.length > 1">共 {{ surveys.length }} 份</text>
      </view>
      <view
        class="survey-card"
        v-for="survey in surveys"
        :key="survey.id"
        @click="goToSurvey(survey)"
      >
        <view class="survey-card-main">
          <view class="survey-card-title-row">
            <text class="survey-card-title">{{ survey.title }}</text>
            <text class="survey-card-badge" :class="{ done: survey.submitted }">
              {{ survey.submitted ? '已填写' : '进行中' }}
            </text>
          </view>
          <text class="survey-card-desc" v-if="survey.description">{{ survey.description }}</text>
          <view class="survey-card-footer">
            <text class="survey-card-time" v-if="survey.endTime">截止 {{ survey.endTime }}</text>
            <text class="survey-card-time" v-else>长期有效</text>
            <text class="survey-card-action">{{ survey.submitted ? '查看 >' : '去填写 >' }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 核心功能入口 -->
    <view class="core-functions-section">
      <view class="section-header">
        <view class="section-title-wrap">
          <u-icon name="grid" size="18" color="#3b5598"></u-icon>
          <text class="section-title">服务中心</text>
        </view>
      </view>
      <view class="function-grid">
        <view class="function-card access" v-if="cardVisible('/subpackages/access/index')" @click="goToAccess">
          <view class="function-icon">
            <view class="icon-bg access-bg">
              <u-icon name="lock-open" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/access/index', '开门') }}</text>
          <text class="function-subtitle">门禁</text>
        </view>

        <view class="function-card repair" v-if="cardVisible('/subpackages/repair/list')" @click="goToRepairs">
          <view class="function-icon">
            <view class="icon-bg repair-bg">
              <u-icon name="pushpin" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/repair/list', '报修') }}</text>
          <text class="function-subtitle">{{ summary.repairStats.pending + summary.repairStats.processing }}个</text>
        </view>

        <view class="function-card notice" v-if="cardVisible('/subpackages/community/notice/notice')" @click="goToNotices">
          <view class="function-icon">
            <view class="icon-bg notice-bg">
              <u-icon name="bell" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/community/notice/notice', '公告') }}</text>
          <text class="function-subtitle">{{ summary.unreadNoticeCount }}未读</text>
        </view>

        <view class="function-card community" v-if="cardVisible('/subpackages/community/activity-list/index')" @click="goToCommunity">
          <view class="function-icon">
            <view class="icon-bg community-bg">
              <u-icon name="home" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/community/activity-list/index', '动态') }}</text>
          <text class="function-subtitle">{{ activities.length }}条</text>
        </view>

        <view class="function-card convenience" v-if="cardVisible('/subpackages/convenience/services/index')" @click="goToConvenience">
          <view class="function-icon">
            <view class="icon-bg convenience-bg">
              <u-icon name="grid" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/convenience/services/index', '便民') }}</text>
          <text class="function-subtitle">服务</text>
        </view>

        <view class="function-card house" v-if="cardVisible('/subpackages/user/house-binding/house-bindings')" @click="goToHouseBindings">
          <view class="function-icon">
            <view class="icon-bg house-bg">
              <u-icon name="home" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/user/house-binding/house-bindings', '房屋') }}</text>
          <text class="function-subtitle">绑定</text>
        </view>

        <view class="function-card task" v-if="cardVisible('/subpackages/tasks/task-list/task-list')" @click="goToTasks">
          <view class="function-icon">
            <view class="icon-bg task-bg">
              <u-icon name="list" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/tasks/task-list/task-list', '任务') }}</text>
          <text class="function-subtitle">互助</text>
        </view>

        <!-- 积分商城暂时隐藏；如需恢复将 v-if="false" 改回 cardVisible('/subpackages/wallet/points-mall/points-mall') -->
        <view class="function-card mall" v-if="false" @click="goToPointsMall">
          <view class="function-icon">
            <view class="icon-bg mall-bg">
              <u-icon name="shopping-cart" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/wallet/points-mall/points-mall', '积分商城') }}</text>
          <text class="function-subtitle">兑换</text>
        </view>

        <view class="function-card feedback" v-if="cardVisible('/subpackages/community/feedback/feedback')" @click="goToFeedback">
          <view class="function-icon">
            <view class="icon-bg feedback-bg">
              <u-icon name="edit-pen" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/community/feedback/feedback', '反馈') }}</text>
          <text class="function-subtitle">意见</text>
        </view>

        <!-- 安保打卡：仅登录用户可见，且受前台菜单控制（安保/物业角色） -->
        <view class="function-card task" v-if="isLoggedIn && cardVisible('/subpackages/home/security-checkin/security-checkin')" @click="goToSecurityCheckin">
          <view class="function-icon">
            <view class="icon-bg task-bg">
              <u-icon name="map" size="28" color="#fff"></u-icon>
            </view>
          </view>
          <text class="function-title">{{ menuTitle('/subpackages/home/security-checkin/security-checkin', '安保打卡') }}</text>
          <text class="function-subtitle">巡逻</text>
        </view>
      </view>
    </view>
    <!-- 社区公告预览 -->
    <view class="notice-preview-section" v-if="notices.length > 0">
      <view class="section-header">
        <view class="section-title-wrap">
          <u-icon name="bell" size="18" color="#3b5598"></u-icon>
          <text class="section-title">社区公告</text>
        </view>
        <text class="more-text" @click="goToNotices">查看全部 ></text>
      </view>
      <view class="notice-preview-list">
        <view class="notice-preview-item" v-for="notice in notices" :key="notice.id" @click="goToNoticeDetail(notice)">
          <view class="notice-dot" :class="{ unread: !notice.isRead }"></view>
          <view class="notice-preview-content">
            <text class="notice-preview-title">{{ notice.title }}</text>
            <text class="notice-preview-time">{{ notice.publishTime || notice.createTime }}</text>
          </view>
        </view>
      </view>
    </view>
    <!-- 无公告时显示空状态 -->
    <view class="notice-preview-section" v-else-if="notices.length === 0">
      <view class="section-header">
        <view class="section-title-wrap">
          <u-icon name="bell" size="18" color="#3b5598"></u-icon>
          <text class="section-title">社区公告</text>
        </view>
      </view>
      <view class="empty-state">
        <u-icon name="info-circle" size="40" color="#ccc"></u-icon>
        <text class="empty-text">暂无公告</text>
      </view>
    </view>

    <!-- 邻里动态 -->
    <view class="activity-section" v-if="activities.length > 0">
      <view class="section-header">
        <view class="section-title-wrap">
          <u-icon name="home" size="18" color="#3b5598"></u-icon>
          <text class="section-title">邻里动态</text>
        </view>
        <text class="more-text" @click="goToCommunity">更多 ></text>
      </view>
      <view class="activity-list">
        <view class="activity-card" v-for="activity in activities" :key="activity.id" @click="goToActivityDetail(activity)">
          <view class="activity-header">
            <image class="activity-avatar" :src="activity.avatar || '/static/logo.png'" mode="aspectFill"></image>
            <view class="activity-meta">
              <text class="activity-author">{{ activity.authorName || activity.nickname || '邻里用户' }}</text>
              <text class="activity-time">{{ activity.publishTime || activity.createTime }}</text>
            </view>
          </view>
          <text class="activity-content">{{ activity.summary || activity.title || activity.content }}</text>
          <view class="activity-images" v-if="activity.images && activity.images.length" :class="['count-' + Math.min(activity.images.length, 3)]">
            <image
              v-for="(img, idx) in activity.images.slice(0, 3)"
              :key="idx"
              :src="img"
              mode="aspectFill"
              class="activity-image"
            ></image>
          </view>
        </view>
      </view>
    </view>
    <!-- 无动态时显示空状态 -->
    <view class="activity-section" v-if="activities.length === 0">
      <view class="section-header">
        <view class="section-title-wrap">
          <u-icon name="home" size="18" color="#3b5598"></u-icon>
          <text class="section-title">邻里动态</text>
        </view>
        <text class="more-text" @click="goToCommunity">更多 ></text>
      </view>
      <view class="empty-state">
        <u-icon name="edit-pen" size="48" color="#3b5598"></u-icon>
        <text class="empty-text">暂无邻里动态</text>
        <text class="empty-subtext">成为第一个发布动态的人吧</text>
        <view class="empty-action" @click="goToPublishActivity">
          <text>发布动态</text>
        </view>
      </view>
    </view>

  </view>
</template>

<script>
import { refreshFrontMenus, hasMenu, menuTitle as getMenuTitle } from '@/utils/frontMenu'
import {articleCarousel, homeSummary, getHomeNotices, getHomeActivities} from "@/api/list/home";
import {sign as signApi, signStatus as getSignStatusApi, signInfo as getSignInfoApi} from "@/api/list/login";
import {getActiveSurveys} from "@/api/list/survey";
export default {
  data() {
    return {
      statusBarHeight: 0,
      navBarHeight: 0,
      // 前台菜单是否已加载（未加载时宫格全部显示，保底可用）
      menuReady: false,
      currentBannerIndex: 0,
      imageLoaded: {},
      summary: {
        currentLocation: '智慧小区 A 区',
        paymentStatus: { pending: false, amount: 0 },
        repairStats: { pending: 0, processing: 0 },
        unreadNoticeCount: 0
      },
      banners: [],
      notices: [],
      activities: [],
      surveys: [],
      isLoggedIn: false,
      signStatus: {},
      pointsInfo: {},
      isSigning: false,
      isLoading: false
    }
  },
  onLoad() {},
  onShow() {
  // 静默刷新前台菜单缓存（失败保底：宫格全显示）
  refreshFrontMenus().then((list) => {
    if (Array.isArray(list)) this.menuReady = true
  })
    this.getStatusBarHeight()
    this.refreshHomeData()
  },
  onPullDownRefresh() {
    this.refreshHomeData(() => {
      uni.stopPullDownRefresh()
    })
  },
  methods: {
    // 前台菜单控制宫格可见性：菜单未加载/无缓存时全部显示（保底）
    cardVisible(url) {
      if (!this.menuReady) return true
      return hasMenu(url)
    },

    // 入口标题跟随后台「前台菜单」配置，未配置时用页面默认文案
    menuTitle(url, fallback) {
      return getMenuTitle(url, fallback)
    },

    getStatusBarHeight() {
      // 获取系统信息（包含状态栏高度）
      const systemInfo = uni.getSystemInfoSync();
      this.statusBarHeight = systemInfo.statusBarHeight; // 状态栏高度（像素）
      // 获取导航栏高度（仅微信小程序需要，其他平台可能不需要）

      // #ifdef MP-WEIXIN
      if (uni.getMenuButtonBoundingClientRect) {
        if (uni.getMenuButtonBoundingClientRect) {
          const menuButtonInfo = uni.getMenuButtonBoundingClientRect();
          // 导航栏高度 = 菜单按钮底部距离 - 状态栏高度
          this.navBarHeight = menuButtonInfo.bottom - systemInfo.statusBarHeight;
        }
      }
      // #endif
    },

    refreshHomeData(callback) {
      this.isLoggedIn = !!uni.getStorageSync('token')
      this.isLoading = true
      Promise.all([
        this.loadSummary(),
        this.loadPointsCard(),
        this.initBannerImages(),
        this.loadNotices(),
        this.loadActivities(),
        this.loadSurveys()
      ]).finally(() => {
        this.isLoading = false
        if (typeof callback === 'function') {
          callback()
        }
      })
    },

    loadSummary() {
      return homeSummary().then(res => {
        if (res) {
          this.summary = {
            currentLocation: res.currentLocation || '智慧小区 A 区',
            paymentStatus: res.paymentStatus || { pending: false, amount: 0 },
            repairStats: res.repairStats || { pending: 0, processing: 0 },
            unreadNoticeCount: res.unreadNoticeCount || 0
          }
        }
      }).catch(err => {
        console.error('加载首页摘要失败', err)
      })
    },

    loadNotices() {
      return getHomeNotices().then(res => {
        this.notices = (res || []).slice(0, 3)
      }).catch(err => {
        console.error('加载公告失败', err)
        this.notices = []
      })
    },

    loadActivities() {
      return getHomeActivities().then(res => {
        // 后端返回分页对象，实际列表数据在 records 字段中
        const records = res && res.records ? res.records : (Array.isArray(res) ? res : [])
        this.activities = records.slice(0, 4).map(post => {
          const images = (post.mediaList || []).map(media => media.url).filter(Boolean)
          return {
            id: post.id,
            images,
            avatar: post.userAvatar,
            authorName: post.userName,
            nickname: post.userName,
            publishTime: post.createdAt,
            createTime: post.createdAt,
            summary: post.content || post.title,
            title: post.title,
            content: post.content
          }
        })
      }).catch(err => {
        console.error('加载动态失败', err)
        this.activities = []
      })
    },

    loadPointsCard() {
      if (!this.isLoggedIn) {
        this.signStatus = {}
        this.pointsInfo = {}
        return Promise.resolve()
      }
      return Promise.all([
        this.loadSignStatus(),
        this.loadPointsInfo()
      ]).catch(err => {
        console.error('加载签到积分失败', err)
      })
    },

    loadSignStatus() {
      return getSignStatusApi().then(res => {
        this.signStatus = res || {}
      }).catch(err => {
        console.error('加载签到状态失败', err)
      })
    },

    loadPointsInfo() {
      return getSignInfoApi().then(res => {
        this.pointsInfo = res || {}
      }).catch(err => {
        console.error('加载积分失败', err)
      })
    },

    handleSign() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      if (this.signStatus.todaySigned || this.isSigning) return
      this.isSigning = true
      signApi().then(() => {
        return Promise.all([this.loadSignStatus(), this.loadPointsInfo()])
      }).then(() => {
        uni.showToast({ title: '签到成功', icon: 'success' })
      }).catch(err => {
        console.error('签到失败', err)
      }).finally(() => {
        this.isSigning = false
      })
    },
    initBannerImages() {
      return articleCarousel().then(response => {
        this.banners = response || []
      }).catch(err => {
        console.error('加载轮播失败', err)
        this.banners = []
      })
    },

    onBannerClick(banner) {
      uni.navigateTo({
        url: `/subpackages/home/article-detail?id=${banner.articleId}`,
        fail: () => {
          uni.showToast({
            title: '页面跳转失败',
            icon: 'none'
          })
        }
      })
    },

    onBannerChange(e) {
      this.currentBannerIndex = e.detail.current
    },

    onImageLoad(index) {
      this.$set(this.imageLoaded, index, true)
    },

    // 导航方法
    goToNotifications() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({
        url: '/subpackages/community/message/message'
      })
    },

    goToPayments() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({
        url: '/pages/payment/payment-list',
        fail: () => {
          uni.showToast({
            title: '即将上线',
            icon: 'none'
          })
        }
      })
    },

    goToAccess() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({
        url: '/subpackages/access/index'
      })
    },

    goToRepairs() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({
        url: '/subpackages/repair/list'
      })
    },

    goToNoticeDetail(notice) {
      uni.navigateTo({
        url: `/subpackages/community/notice/detail?id=${notice.id}`
      })
    },

    goToActivityDetail(activity) {
      uni.navigateTo({
        url: `/subpackages/community/post-detail?id=${activity.id}`
      })
    },

    goToNotices() {
      uni.navigateTo({
        url: '/subpackages/community/notice/notice'
      })
    },

    goToConvenience() {
      uni.navigateTo({ url: '/subpackages/convenience/services/index' })
    },

    goToHouseBindings() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({ url: '/subpackages/user/house-binding/house-bindings' })
    },

    goToTasks() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({ url: '/subpackages/tasks/task-list/task-list' })
    },

    goToPointsMall() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({ url: '/subpackages/wallet/points-mall/points-mall' })
    },

    goToFeedback() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({ url: '/subpackages/community/feedback/feedback' })
    },

    loadSurveys() {
      return getActiveSurveys().then(res => {
        this.surveys = Array.isArray(res) ? res : []
      }).catch(err => {
        console.error('加载进行中问卷失败', err)
        this.surveys = []
      })
    },

    goToSurvey(survey) {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({ url: '/subpackages/community/survey/detail?id=' + survey.id })
    },

    goToSecurityCheckin() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({ url: '/subpackages/home/security-checkin/security-checkin' })
    },
    goToCommunity() {
      uni.navigateTo({
        url: '/subpackages/community/activity-list/index'
      })
    },

    // 未登录时引导登录（游客可先浏览首页、公告、动态等内容）
    requireLogin() {
      uni.showToast({ title: '该功能需要登录', icon: 'none' })
      setTimeout(() => {
        uni.navigateTo({ url: '/pages/login/login' })
      }, 500)
    },

    goToPublishActivity() {
      if (!this.isLoggedIn) {
        this.requireLogin()
        return
      }
      uni.navigateTo({
        url: '/subpackages/community/activity-list/apublish'
      })
    }
  }
}
</script>

<style lang="scss">
.home-page {
  background: linear-gradient(to right, #e0ecfa 0%, #f4f6f9 50%, #f6f4fc 100%);
  min-height: 100vh;
  position: relative;
  padding-bottom: calc(30rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(30rpx + env(safe-area-inset-bottom));

  .page-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60rpx 0;

    .loading-text {
      margin-top: 16rpx;
      font-size: 26rpx;
      color: #999;
    }
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 60rpx 0;
    background: linear-gradient(150deg, #ffffff 0%, #ffffff 50%, #e4edf9 100%);
    border-radius: 24rpx;
    box-shadow: 0 4rpx 20rpx rgba(59, 85, 152, 0.08);

    .empty-text {
      margin-top: 16rpx;
      font-size: 26rpx;
      color: #999;
    }

    .empty-subtext {
      margin-top: 8rpx;
      font-size: 24rpx;
      color: #bbb;
    }

    .empty-action {
      margin-top: 24rpx;
      padding: 14rpx 36rpx;
      background: linear-gradient(135deg, #3b5598, #5a7bcd);
      border-radius: 30rpx;
      box-shadow: 0 4rpx 14rpx rgba(59, 85, 152, 0.25);

      text {
        font-size: 26rpx;
        color: #fff;
        font-weight: 500;
      }

      &:active {
        transform: scale(0.96);
      }
    }
  }

  .section-header {
    .section-title-wrap {
      display: flex;
      align-items: center;

      .section-title {
        margin-left: 10rpx;
      }
    }
  }

  .status-card {
    margin: 0 35rpx 20rpx;
    background: rgba(255, 255, 255, 0.85);
    border-radius: 24rpx;
    padding: 30rpx;
    box-shadow: 0 4rpx 20rpx rgba(59, 85, 152, 0.08);

    .status-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 25rpx;

      .welcome-section {
        .welcome-text {
          display: block;
          font-size: 26rpx;
          color: #666;
          margin-bottom: 4rpx;
        }
        .location-text {
          font-size: 36rpx;
          font-weight: 700;
          color: #333;
        }
      }

      .notification-btn {
        width: 60rpx;
        height: 60rpx;
        background: rgba(159, 159, 159, 0.1);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;

        .notification-badge {
          position: absolute;
          top: 0;
          right: 2rpx;
          background: #f5222d;
          width: 15rpx;
          height: 15rpx;
          border-radius: 10rpx;
        }
      }
    }

    .status-stats {
      display: flex;
      justify-content: space-around;

      .stat-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 16rpx 24rpx;
        border-radius: 16rpx;
        background: rgba(240, 244, 248, 0.6);

        &.payment {
          background: rgba(255, 107, 53, 0.1);

          .stat-value.active {
            color: #ff6b35;
          }
        }

        &.repair {
          background: rgba(59, 85, 152, 0.1);

          .stat-value.active {
            color: #3b5598;
          }
        }

        &.notice {
          background: rgba(7, 193, 96, 0.1);

          .stat-value.active {
            color: #07c160;
          }
        }

        &:active {
          background: rgba(59, 85, 152, 0.08);
        }

        .stat-value {
          font-size: 32rpx;
          font-weight: 700;
          color: #999;
          margin-bottom: 6rpx;

          &.active {
            color: #ff6b35;
          }
        }

        .stat-label {
          font-size: 22rpx;
          color: #666;
        }
      }
    }
  }

  .points-card {
    margin: 0 35rpx 20rpx;
    padding: 24rpx;
    background: #ffffff;
    border-radius: 24rpx;
    box-shadow: 0 4rpx 20rpx rgba(59, 85, 152, 0.08);
    display: flex;
    align-items: center;
    justify-content: space-between;

    .points-main {
      display: flex;
      align-items: center;
      min-width: 0;

      .points-icon {
        width: 80rpx;
        height: 80rpx;
        border-radius: 24rpx;
        background: linear-gradient(135deg, #ff8f3f, #f56342);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .points-info {
        margin-left: 18rpx;
        min-width: 0;

        .points-title {
          display: block;
          font-size: 30rpx;
          font-weight: 600;
          color: #263243;
        }

        .points-desc {
          display: block;
          margin-top: 6rpx;
          font-size: 22rpx;
          color: #7b8494;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }
    }

    .points-right {
      display: flex;
      align-items: center;
      flex-shrink: 0;

      .points-value {
        display: flex;
        align-items: baseline;
        margin-right: 18rpx;

        .points-number {
          font-size: 36rpx;
          line-height: 1;
          font-weight: 700;
          color: #f08729;
        }

        .points-unit {
          margin-left: 6rpx;
          font-size: 22rpx;
          color: #7b8494;
        }
      }

      .sign-button {
        margin: 0;
        padding: 0;
        width: 124rpx;
        height: 56rpx;
        line-height: 56rpx;
        border-radius: 28rpx;
        background: #3b5598;
        color: #ffffff;
        font-size: 24rpx;
        font-weight: 500;

        &::after {
          border: none;
        }

        &.signed {
          background: #edf1f7;
          color: #8a94a6;
        }

        &:active {
          transform: scale(0.96);
        }
      }
    }
  }
  .banner-section {
    margin: 0 35rpx 30rpx;

    .banner-swiper {
      height: 320rpx;
      border-radius: 25rpx;
      overflow: hidden;
      box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);

      .banner-item {
        position: relative;
        width: 100%;
        height: 100%;
        overflow: hidden;
        border-radius: 16rpx;

        .banner-image {
          width: 100%;
          height: 100%;
          transition: transform 0.3s ease;
          border-radius: 16rpx;

          &.loading {
            opacity: 0;
          }

          &:not(.loading) {
            opacity: 1;
          }
        }

        .banner-content {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          background: linear-gradient(transparent, rgba(0, 0, 0, 0.7));
          padding: 60rpx 30rpx 30rpx;
          color: white;

          .banner-title {
            display: block;
            font-size: 32rpx;
            font-weight: 600;
            margin-bottom: 8rpx;
            line-height: 1.3;
            text-shadow: 0 2rpx 4rpx rgba(0, 0, 0, 0.3);
          }

          .banner-desc {
            display: block;
            font-size: 24rpx;
            opacity: 0.9;
            line-height: 1.4;
          }
        }

        &:active {
          transform: scale(0.98);
          transition: transform 0.1s ease;
        }
      }
    }
  }

  .survey-section {
    margin: 0 35rpx 30rpx;

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 18rpx;

      .section-title {
        font-size: 32rpx;
        font-weight: 600;
        color: #333;
      }

      .survey-count {
        font-size: 24rpx;
        color: #8a94a6;
      }
    }

    .survey-card {
      background: linear-gradient(135deg, #ffffff 0%, #eef3fc 100%);
      border: 1rpx solid rgba(59, 85, 152, 0.12);
      border-radius: 24rpx;
      padding: 26rpx 28rpx;
      margin-bottom: 16rpx;
      box-shadow: 0 4rpx 20rpx rgba(59, 85, 152, 0.08);

      &:last-child {
        margin-bottom: 0;
      }

      &:active {
        transform: scale(0.98);
      }

      .survey-card-title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16rpx;

        .survey-card-title {
          flex: 1;
          font-size: 30rpx;
          font-weight: 600;
          color: #263243;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .survey-card-badge {
          flex-shrink: 0;
          padding: 4rpx 14rpx;
          border-radius: 18rpx;
          background: rgba(59, 85, 152, 0.12);
          color: #3b5598;
          font-size: 20rpx;

          &.done {
            background: rgba(7, 193, 96, 0.12);
            color: #07c160;
          }
        }
      }

      .survey-card-desc {
        display: block;
        margin-top: 10rpx;
        font-size: 24rpx;
        color: #6b7688;
        line-height: 1.45;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .survey-card-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 14rpx;

        .survey-card-time {
          font-size: 22rpx;
          color: #8a94a6;
        }

        .survey-card-action {
          font-size: 25rpx;
          font-weight: 600;
          color: #3b5598;
        }
      }
    }
  }

  .core-functions-section {
    margin: 0 35rpx 30rpx;

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 18rpx;

      .section-title {
        font-size: 32rpx;
        font-weight: 600;
        color: #333;
      }
    }

    .function-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16rpx;
      padding: 22rpx 16rpx;
      background: #ffffff;
      border-radius: 24rpx;
      box-shadow: 0 4rpx 20rpx rgba(59, 85, 152, 0.08);

      .function-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        min-width: 0;
        padding: 16rpx 4rpx;
        border-radius: 16rpx;
        background: #f6f8fb;

        .function-icon {
          width: 88rpx;
          height: 88rpx;
          display: flex;
          align-items: center;
          justify-content: center;

          .icon-bg {
            width: 80rpx;
            height: 80rpx;
            border-radius: 24rpx;
            display: flex;
            align-items: center;
            justify-content: center;

            &.access-bg {
              background: linear-gradient(135deg, #f5a623, #e8830c);
            }

            &.repair-bg {
              background: linear-gradient(135deg, #ff8f3f, #f56342);
            }

            &.notice-bg {
              background: linear-gradient(135deg, #27b567, #109958);
            }

            &.community-bg {
              background: linear-gradient(135deg, #2ba7c9, #168aaf);
            }

            &.convenience-bg {
              background: linear-gradient(135deg, #8d63d8, #7548c4);
            }

            &.house-bg {
              background: linear-gradient(135deg, #23b48f, #109b7a);
            }

            &.task-bg {
              background: linear-gradient(135deg, #5b7bd5, #3b5598);
            }

            &.mall-bg {
              background: linear-gradient(135deg, #e8574b, #c9382e);
            }

            &.feedback-bg {
              background: linear-gradient(135deg, #6d7d95, #53617a);
            }
          }
        }

        .function-title {
          max-width: 100%;
          margin-top: 12rpx;
          font-size: 28rpx;
          line-height: 1.2;
          font-weight: 600;
          color: #333;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .function-subtitle {
          max-width: 100%;
          margin-top: 6rpx;
          font-size: 24rpx;
          line-height: 1.2;
          color: #8a94a6;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        &:active {
          transform: scale(0.96);
          background: #eef3fa;
        }
      }
    }
  }
  .notice-preview-section {
    padding: 0 35rpx 35rpx;

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 25rpx;

      .section-title {
        font-size: 32rpx;
        font-weight: 600;
        color: #333;
      }

      .more-text {
        font-size: 26rpx;
        color: #3b5598;
      }
    }

    .notice-preview-list {
      background: linear-gradient(150deg, #ffffff 0%, #ffffff 50%, #e4edf9 100%);
      border-radius: 30rpx;
      padding: 25rpx;

      .notice-preview-item {
        display: flex;
        align-items: center;
        padding: 18rpx 0;
        border-bottom: 1rpx solid rgba(193, 224, 255, 0.2);

        &:last-child {
          border-bottom: none;
        }

        .notice-dot {
          width: 8rpx;
          height: 8rpx;
          border-radius: 50%;
          background: rgba(193, 224, 255, 0.5);
          margin-right: 20rpx;
          flex-shrink: 0;

          &.unread {
            background: #3b5598;
            box-shadow: 0 0 0 4rpx rgba(59, 85, 152, 0.2);
          }
        }

        .notice-preview-content {
          flex: 1;

          .notice-preview-title {
            display: block;
            font-size: 28rpx;
            color: #333;
            font-weight: 500;
            margin-bottom: 6rpx;
            line-height: 1.4;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .notice-preview-time {
            display: block;
            font-size: 24rpx;
            color: #999;
          }
        }

        &:active {
          background: rgba(59, 85, 152, 0.05);
          margin: 0 -25rpx;
          padding-left: 25rpx;
          padding-right: 25rpx;
          border-radius: 12rpx;
        }
      }
    }
  }

  .activity-section {
    padding: 0 35rpx 40rpx;

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 25rpx;

      .section-title {
        font-size: 32rpx;
        font-weight: 600;
        color: #333;
      }

      .more-text {
        font-size: 26rpx;
        color: #3b5598;
      }
    }

    .activity-list {
      .activity-card {
        background: linear-gradient(150deg, #ffffff 0%, #ffffff 50%, #e4edf9 100%);
        border-radius: 24rpx;
        padding: 25rpx;
        margin-bottom: 20rpx;

        &:active {
          transform: scale(0.98);
        }

        .activity-header {
          display: flex;
          align-items: center;
          margin-bottom: 16rpx;

          .activity-avatar {
            width: 64rpx;
            height: 64rpx;
            border-radius: 32rpx;
            margin-right: 16rpx;
            background: #f0f4f8;
          }

          .activity-meta {
            display: flex;
            flex-direction: column;

            .activity-author {
              font-size: 28rpx;
              font-weight: 600;
              color: #333;
            }

            .activity-time {
              font-size: 22rpx;
              color: #999;
            }
          }
        }

        .activity-content {
          font-size: 28rpx;
          color: #333;
          line-height: 1.5;
          margin-bottom: 16rpx;
          overflow: hidden;
          text-overflow: ellipsis;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .activity-images {
          display: grid;
          gap: 12rpx;

          &.count-1 {
            grid-template-columns: 1fr;

            .activity-image {
              height: 320rpx;
            }
          }

          &.count-2 {
            grid-template-columns: repeat(2, 1fr);

            .activity-image {
              height: 240rpx;
            }
          }

          &.count-3 {
            grid-template-columns: repeat(3, 1fr);

            .activity-image {
              height: 180rpx;
            }
          }

          .activity-image {
            width: 100%;
            border-radius: 12rpx;
            background: #f0f4f8;
          }
        }
      }
    }
  }
}
</style>
