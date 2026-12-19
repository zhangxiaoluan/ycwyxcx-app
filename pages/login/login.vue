<template>
  <view class="login-container">
    <!-- 返回入口：用户可取消登录返回上一页 -->
    <view class="back-btn" @click="handleBack">
      <u-icon name="arrow-left" size="22" color="#3b5598"></u-icon>
      <text class="back-text">返回</text>
    </view>

    <!-- 背景装饰 -->
    <view class="bg-decoration">
      <view class="bg-shape shape-1"></view>
      <view class="bg-shape shape-2"></view>
      <view class="bg-shape shape-3"></view>
    </view>

    <!-- 主要内容区域 -->
    <view class="login-content">
      <!-- Logo区域 -->
      <view class="logo-section">
        <view class="logo-container">
          <image src="/static/logo.png" class="logo" mode="aspectFit"></image>
        </view>
        <text class="app-title">智慧物业</text>
        <text class="app-subtitle">智慧物业服务平台</text>
      </view>

      <!-- 输入区域 -->
      <view class="input-section">
        <view class="other-login">
          <button
              class="phone-login-btn"
              open-type="getPhoneNumber"
              @getphonenumber="HandlePhoneNumber"
              :disabled="isLoading"
          >
            <u-icon name="phone" size="34" color="#3b5598" v-if="!isLoading"></u-icon>
            <text class="phone-text" v-if="!isLoading">手机号快捷登录</text>
            <u-loading-icon size="34" color="#3b5598" v-else></u-loading-icon>
          </button>
        </view>

        <!-- 用户服务协议与隐私授权 -->
        <view class="agreement">
          <view class="agreement-item">
            <u-checkbox-group v-model="agreedToTerms" @change="handleTermsChange">
              <u-checkbox
                  active-color="#3b5598"
                  name="agreed"
                  shape="circle"
                  size="19"
              ></u-checkbox>
            </u-checkbox-group>
            <text class="agreement-text">
              我已阅读并同意
              <text class="link" @click="openUserAgreement">《用户服务协议》</text>
              和
              <text class="link" @click="openPrivacyPolicy">《隐私政策》</text>
            </text>
          </view>          <text class="agreement-note">同意后才会发起手机号授权；位置、相机、相册权限将在使用对应功能时另行请求，可随时在微信设置中撤回。</text>

        </view>

        <!-- 暂不登录：游客可继续浏览公告、社区动态、便民信息 -->
        <view class="skip-login" @click="skipLogin">
          <text class="skip-login-text">暂不登录，先逛逛</text>
        </view>
        <text class="skip-login-note">浏览公告、社区动态、便民信息无需登录；登录后才能使用报修、房屋绑定等个人功能</text>
      </view>
    </view>


  </view>
</template>

<script>
import {Login} from '../../api/list/login'

export default {
  name: 'Login',
  data() {
    return {
      agreedToTerms: [],
      isLoading: false
    }
  },
  methods: {
    HandlePhoneNumber(e) {
      const detail = e.detail || {}

      if (this.agreedToTerms.length === 0) {
        uni.showToast({title: '请先阅读并同意用户服务协议和隐私政策', icon: 'none'})
        return
      }

      if (!detail.code) {
        uni.showToast({title: '未获取手机号授权，请重新点击登录', icon: 'none'})
        return
      }

      this.isLoading = true
      uni.login({
        provider: 'weixin',
        onlyAuthorize: true,
        success: loginRes => {
          if (!loginRes.code) {
            this.isLoading = false
            uni.showToast({title: '获取微信登录凭证失败，请重试', icon: 'none'})
            return
          }
          this.toLogin(loginRes.code, detail.code)
        },
        fail: () => {
          this.isLoading = false
          uni.showToast({title: '获取微信登录凭证失败，请重试', icon: 'none'})
        }
      })
    },

    toLogin(code, phoneCode) {
      Login({code, phoneCode}).then(res => {
        const token = res.token || ''
        if (!token) {
          throw new Error('登录凭证获取失败')
        }

        uni.removeStorageSync('wyUserInfo')
        uni.setStorageSync('token', token)
        uni.setStorageSync('wyUserInfo', {
          userId: res.userId,
          loginName: res.loginName,
          avatar: res.avatar
        })
        this.redirectToHome()
        this.isLoading = false
      }).catch(error => {
        this.isLoading = false
        uni.showToast({
          title: (error && (error.message || error.errMsg)) || '登录失败，请稍后重试',
          icon: 'none'
        })
      })
    },

    handleTermsChange(value) {
      this.agreedToTerms = value
    },

    openUserAgreement() {
      uni.navigateTo({
        url: '/subpackages/settings/agreement/agreement?type=user'
      })
    },

    openPrivacyPolicy() {
      uni.navigateTo({
        url: '/subpackages/settings/agreement/agreement?type=privacy'
      })
    },

    redirectToHome() {
      // 从功能页跳来登录的，登录成功返回原页面继续操作；直接打开登录页则回首页
      const pages = getCurrentPages()
      if (pages.length > 1) {
        uni.navigateBack({delta: 1})
      } else {
        uni.switchTab({url: '/pages/index/index'})
      }
    },

    // 取消登录：有上一页则返回，否则回首页
    handleBack() {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        uni.navigateBack({delta: 1})
      } else {
        uni.switchTab({url: '/pages/index/index'})
      }
    },

    // 暂不登录：以游客身份继续浏览
    skipLogin() {
      uni.showToast({title: '可先浏览公告和社区动态', icon: 'none'})
      setTimeout(() => {
        uni.switchTab({url: '/pages/index/index'})
      }, 300)
    }
  }
}
</script>

<style lang="scss">
.login-container {
  position: relative;
  min-height: 100vh;

  /* 返回按钮 */
  .back-btn {
    position: absolute;
    top: 24rpx;
    left: 24rpx;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 8rpx;
    padding: 12rpx 20rpx 12rpx 8rpx;
    border-radius: 32rpx;
    background: rgba(255, 255, 255, 0.7);

    .back-text {
      font-size: 26rpx;
      color: #3b5598;
    }
  }

  /* 暂不登录 */
  .skip-login {
    margin-top: 40rpx;
    text-align: center;
    padding: 16rpx;

    .skip-login-text {
      font-size: 28rpx;
      color: #3b5598;
      text-decoration: underline;
    }
  }

  .skip-login-note {
    display: block;
    margin-top: 8rpx;
    font-size: 22rpx;
    color: #999;
    text-align: center;
    line-height: 1.6;
  }
  background: linear-gradient(135deg, #ffffff 0%, #ffffff 50%, #7052a454 100%);
  display: flex;
  /* 用 flex-start + 子元素 margin:auto 居中：小屏内容超高时可滚动，不会把「暂不登录」裁掉 */
  align-items: flex-start;
  justify-content: center;
  padding: 120rpx 40rpx 60rpx;
  overflow-y: auto;
  box-sizing: border-box;

  /* 背景装饰 */
  .bg-decoration {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    overflow: hidden;

    .bg-shape {
      position: absolute;
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(10px);
      border-radius: 50%;
    }

    .shape-1 {
      width: 300rpx;
      height: 300rpx;
      top: -150rpx;
      right: -150rpx;
      background: radial-gradient(circle, rgba(108, 115, 211, 0.3), rgba(108, 115, 211, 0.1));
      animation: float-1 8s ease-in-out infinite;
    }

    .shape-2 {
      width: 200rpx;
      height: 200rpx;
      bottom: 100rpx;
      left: -100rpx;
      background: radial-gradient(circle, rgba(112, 82, 164, 0.3), rgba(112, 82, 164, 0.1));
      animation: float-2 10s ease-in-out infinite;
    }

    .shape-3 {
      width: 150rpx;
      height: 150rpx;
      top: 40%;
      right: 50rpx;
      background: radial-gradient(circle, rgba(59, 85, 152, 0.2), rgba(59, 85, 152, 0.05));
      animation: float-3 12s ease-in-out infinite;
    }

    @keyframes float-1 {
      0%, 100% {
        transform: translateY(0) rotate(0deg);
      }
      50% {
        transform: translateY(-30rpx) rotate(180deg);
      }
    }

    @keyframes float-2 {
      0%, 100% {
        transform: translateX(0) translateY(0);
      }
      50% {
        transform: translateX(20rpx) translateY(-20rpx);
      }
    }

    @keyframes float-3 {
      0%, 100% {
        transform: scale(1) rotate(0deg);
      }
      50% {
        transform: scale(1.1) rotate(90deg);
      }
    }
  }

  /* 主要内容区域 */
  .login-content {
    width: 100%;
    max-width: 700rpx;
    padding: 0;
    position: relative;
    margin: auto 0;

    /* Logo区域 */
    .logo-section {
      text-align: center;
      color: #fff;

      .logo-container {
        width: 120rpx;
        height: 120rpx;
        margin: 0 auto 20rpx;
        background: rgba(255, 255, 255, 0.2);
        border-radius: 25rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        backdrop-filter: blur(10px);

        .logo {
          width: 80rpx;
          height: 80rpx;
        }

      }

      .app-title {
        display: block;
        font-size: 44rpx;
        font-weight: 700;
        margin-bottom: 12rpx;
        letter-spacing: 2rpx;
        color: #3b5598;
      }

      .app-subtitle {
        display: block;
        font-size: 26rpx;
        opacity: 0.8;
        color: rgba(78, 78, 78, 0.4);
      }


    }

    /* 输入区域 */
    .input-section {
      padding: 50rpx 40rpx 40rpx;


      /* 其他登录方式 */
      .other-login {
        margin-bottom: 40rpx;


        ::v-deep .phone-login-btn {
          width: 100%;
          height: 85rpx;
          background: #fff;
          border: 1px solid;
          border-radius: 100rpx;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #3b5598;
          font-size: 30rpx;
          font-weight: 500;
          transition: all 0.3s ease;

          &:active {
            background: #f8f9fa;
            border-color: #3b5598;
            transform: translateY(2rpx);
          }

          &[disabled] {
            opacity: 0.6;
            transform: none;
          }
        }

        .phone-text {
          margin-left: 16rpx;
        }
      }

      /* 用户协议 */
      .agreement {
        display: flex;
        flex-direction: column;
        align-items: stretch;

        .agreement-item {
          display: flex;
          align-items: flex-start;
          justify-content: center;
        }

        .agreement-text {
          font-size: 24rpx;
          color: #666;
          line-height: 1.5;
          flex: 1;
          padding-top: 2rpx;
        }

        .link {
          color: #3b5598;
          margin: 0 4rpx;
          touch-action: manipulation;
        }        .agreement-note {
          display: block;
          width: 100%;
          margin-top: 10rpx;
          font-size: 21rpx;
          line-height: 1.5;
          color: #8a94a6;
        }

      }
    }
  }

}
</style>
