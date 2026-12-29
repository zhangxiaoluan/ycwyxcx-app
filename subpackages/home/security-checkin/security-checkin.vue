<template>
  <view class="security-checkin-page">
    <view class="form-container">
      <!-- 打卡说明 -->
      <view class="tips-card">
        <u-icon name="info-circle" size="18" color="#3b5598"></u-icon>
        <text class="tips-text">拍照即打卡：上传现场照片即可，照片会自动添加当前时间水印</text>
      </view>

      <!-- 图片上传 -->
      <view class="form-card">
        <view class="card-title">
          <u-icon name="camera" size="20" color="#3b5598"></u-icon>
          <text>现场照片</text>
          <text class="required">*</text>
        </view>

        <view class="image-upload">
          <view class="image-list">
            <view
              class="image-item"
              v-for="(image, index) in formData.imageUrls"
              :key="index"
            >
              <image
                :src="image"
                mode="aspectFill"
                class="uploaded-image"
                @click="previewImage(index)"
              ></image>
              <view class="delete-btn" @click.stop="deleteImage(index)">
                <u-icon name="close" size="14" color="#fff"></u-icon>
              </view>
            </view>

            <view class="upload-btn" @click="chooseImage" v-if="formData.imageUrls.length < maxImages && !uploading">
              <u-icon name="plus" size="40" color="#a9b6cc"></u-icon>
              <text class="upload-text">拍照 / 上传</text>
            </view>

            <view class="upload-btn" v-if="uploading">
              <u-loading-icon size="28" color="#3b5598"></u-loading-icon>
              <text class="upload-text">处理中...</text>
            </view>
          </view>
          <text class="upload-tip">必传至少 1 张，最多 15 张；照片自动压缩并添加时间水印，点击可预览</text>
        </view>
      </view>
    </view>

    <!-- 离屏画布：仅用于给照片合成时间水印（移出屏幕外显示，不能 display:none） -->
    <canvas
      canvas-id="watermarkCanvas"
      class="watermark-canvas"
      :style="{ width: canvasWidth + 'px', height: canvasHeight + 'px' }"
    ></canvas>

    <!-- 提交按钮 -->
    <view class="submit-section">
      <button class="submit-btn" :disabled="loading || uploading" @click="submitCheckin">
        <u-icon name="checkmark" size="18" color="#fff" v-if="!loading"></u-icon>
        <u-loading-icon size="18" color="#fff" v-if="loading"></u-loading-icon>
        <text>{{ submitButtonText }}</text>
      </button>
    </view>
  </view>
</template>

<script>
import { securityCheckin } from '@/api/list/home'
import { uploadFile } from '@/api/list/login'
import { guardPage } from '@/utils/frontMenu'

export default {
  data() {
    return {
      loading: false,
      uploading: false,
      canvasWidth: 300,
      canvasHeight: 200,
      maxImages: 15,
      formData: {
        imageUrls: []
      }
    }
  },
  computed: {
    submitButtonText() {
      if (this.loading) return '打卡提交中...'
      if (this.uploading) return '照片处理中...'
      return '确认打卡'
    }
  },
  onLoad() {
    // 登录拦截：游客直接引导去登录
    if (!uni.getStorageSync('token')) {
      uni.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => {
        uni.navigateTo({ url: '/pages/login/login' })
      }, 600)
      return
    }
    // 前台菜单权限拦截：非安保/物业角色无该菜单时退回
    guardPage('/subpackages/home/security-checkin/security-checkin')
  },
  methods: {
    previewImage(index) {
      uni.previewImage({
        current: this.formData.imageUrls[index],
        urls: this.formData.imageUrls
      })
    },

    deleteImage(index) {
      this.formData.imageUrls.splice(index, 1)
    },

    // 选择照片 -> 逐张加时间水印 -> 上传
    chooseImage() {
      if (this.uploading) return
      const remaining = this.maxImages - this.formData.imageUrls.length
      if (remaining <= 0) {
        uni.showToast({ title: '最多上传 ' + this.maxImages + ' 张照片', icon: 'none' })
        return
      }
      uni.chooseImage({
        count: remaining,
        sizeType: ['compressed'],
        sourceType: ['camera', 'album'],
        success: async (res) => {
          let files = []
          if (res.tempFiles && res.tempFiles.length) {
            files = res.tempFiles.map(f => (f && f.path ? f.path : f)).filter(Boolean)
          } else if (res.tempFilePaths) {
            files = res.tempFilePaths.slice()
          }
          if (!files.length) return

          this.uploading = true
          try {
            // 共用同一块 canvas，必须串行压缩+加水印+上传，避免多张图同时画互相覆盖
            for (let i = 0; i < files.length; i++) {
              const path = files[i]
              uni.showLoading({ title: '压缩水印 ' + (i + 1) + '/' + files.length, mask: true })
              let uploadPath = path
              try {
                uploadPath = await this.addTimeWatermark(path)
              } catch (e) {
                // 极个别机型画布异常时兜底用原图，保证打卡不被卡住
                console.warn('添加时间水印失败，使用原图:', e)
                uploadPath = path
              }

              uni.showLoading({ title: '上传 ' + (i + 1) + '/' + files.length, mask: true })
              const upRes = await uploadFile(uploadPath)
              if (upRes && (upRes.code == 200 || upRes.code == '200') && upRes.url) {
                this.formData.imageUrls.push(upRes.url)
              } else {
                uni.hideLoading()
                uni.showToast({ title: '照片上传失败，请重试', icon: 'none' })
              }
            }
          } catch (err) {
            console.error('上传照片异常:', err)
            uni.hideLoading()
            uni.showToast({ title: '照片上传失败，请重试', icon: 'none' })
          } finally {
            uni.hideLoading()
            this.uploading = false
          }
        },
        fail: (err) => {
          if (err && err.errMsg && err.errMsg.indexOf('cancel') === -1) {
            console.error('选择照片失败:', err)
          }
        }
      })
    },

    // 计算水印布局参数（细竖条 + 两行白字：大号时间 + 小字日期星期），尺寸按图片短边等比缩放
    buildWatermarkLayout(drawW, drawH, d) {
      const pad = (n) => (n < 10 ? '0' + n : '' + n)
      const weekNames = ['日', '一', '二', '三', '四', '五', '六']
      const timeText = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
      const dateText = d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) +
        ' 星期' + weekNames[d.getDay()]

      const base = Math.min(drawW, drawH)
      const timeFont = Math.max(18, Math.round(base * 0.034))
      const dateFont = Math.max(12, Math.round(timeFont * 0.58))
      return {
        timeText,
        dateText,
        timeFont,
        dateFont,
        barW: Math.max(2, Math.round(base * 0.004)),
        gap: Math.round(timeFont * 0.42),
        marginX: Math.round(base * 0.035),
        marginBottom: Math.round(base * 0.032),
        rowGap: Math.round(timeFont * 0.34),
        shadowOffset: Math.max(1, Math.round(timeFont * 0.045 * 10) / 10)
      }
    },

    // 压缩照片（最大边1280 + JPEG quality 0.75，单张约150~350KB）并在左下角画细竖条时间水印，返回新文件路径
    addTimeWatermark(filePath) {
      return new Promise((resolve, reject) => {
        uni.getImageInfo({
          src: filePath,
          success: (info) => {
            const origW = info.width
            const origH = info.height
            if (!origW || !origH) {
              reject(new Error('无法读取图片尺寸'))
              return
            }
            // 最大边限制在 1280，避免超大画布导出失败或内存过高
            const scale = Math.min(1, 1280 / Math.max(origW, origH))
            const drawW = Math.max(1, Math.round(origW * scale))
            const drawH = Math.max(1, Math.round(origH * scale))
            const lay = this.buildWatermarkLayout(drawW, drawH, new Date())

            this.canvasWidth = drawW
            this.canvasHeight = drawH

            this.$nextTick(() => {
              setTimeout(() => {
                try {
                  const ctx = uni.createCanvasContext('watermarkCanvas', this)
                  ctx.clearRect(0, 0, drawW, drawH)
                  ctx.drawImage(filePath, 0, 0, drawW, drawH)
                  if (ctx.setTextBaseline) ctx.setTextBaseline('alphabetic')

                  // 左下角位置：日期行基线贴下边距，时间行在其上方
                  const dateY = drawH - lay.marginBottom
                  const timeY = dateY - lay.dateFont - lay.rowGap
                  const barX = lay.marginX
                  const barTop = timeY - lay.timeFont * 0.8
                  const barBottom = dateY
                  const textX = barX + lay.barW + lay.gap

                  // 竖条外圈柔和暗晕（保证白色墙面背景下细竖条也清晰），再画纯白细竖条
                  ctx.setFillStyle('rgba(0, 0, 0, 0.16)')
                  ctx.fillRect(barX - 3, barTop - 3, lay.barW + 6, (barBottom - barTop) + 6)
                  ctx.setFillStyle('rgba(0, 0, 0, 0.28)')
                  ctx.fillRect(barX - 1.5, barTop - 1.5, lay.barW + 3, (barBottom - barTop) + 3)
                  ctx.setFillStyle('#ffffff')
                  ctx.fillRect(barX, barTop, lay.barW, barBottom - barTop)

                  // 白字带两圈偏移柔影，不画黑底框，清爽不挡画面
                  const drawShadowText = (text, x, y, fontSize, fauxBold) => {
                    ctx.setFontSize(fontSize)
                    const dirs = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
                    const rings = [
                      { d: lay.shadowOffset * 2.2, color: 'rgba(0, 0, 0, 0.16)' },
                      { d: lay.shadowOffset, color: 'rgba(0, 0, 0, 0.38)' }
                    ]
                    rings.forEach((ring) => {
                      ctx.setFillStyle(ring.color)
                      dirs.forEach((dir) => {
                        ctx.fillText(text, x + dir[0] * ring.d, y + dir[1] * ring.d)
                      })
                    })
                    ctx.setFillStyle('#ffffff')
                    ctx.fillText(text, x, y)
                    if (fauxBold) ctx.fillText(text, x + 0.6, y)
                  }

                  drawShadowText(lay.timeText, textX, timeY, lay.timeFont, true)
                  drawShadowText(lay.dateText, textX, dateY, lay.dateFont, false)

                  ctx.draw(false, () => {
                    setTimeout(() => {
                      uni.canvasToTempFilePath({
                        canvasId: 'watermarkCanvas',
                        x: 0,
                        y: 0,
                        width: drawW,
                        height: drawH,
                        destWidth: drawW,
                        destHeight: drawH,
                        fileType: 'jpg',
                        quality: 0.75,
                        success: (r) => resolve(r.tempFilePath),
                        fail: (err) => reject(err)
                      }, this)
                    }, 200)
                  })
                } catch (e) {
                  reject(e)
                }
              }, 120)
            })
          },
          fail: (err) => reject(err)
        })
      })
    },

    // 提交打卡（只提交照片列表，不再提交位置/类型/备注）
    submitCheckin() {
      if (this.loading || this.uploading) return
      if (!this.formData.imageUrls.length) {
        uni.showToast({ title: '请先上传现场照片', icon: 'none' })
        return
      }

      this.loading = true
      securityCheckin({ imageUrls: this.formData.imageUrls })
        .then(() => {
          uni.showToast({ title: '打卡成功', icon: 'success', duration: 1500 })
          setTimeout(() => {
            uni.navigateBack()
          }, 1200)
        })
        .catch((error) => {
          console.error('打卡失败:', error)
          uni.showToast({
            title: '打卡失败，请重试',
            icon: 'none',
            duration: 2000
          })
        })
        .finally(() => {
          this.loading = false
        })
    }
  }
}
</script>

<style lang="scss">
.security-checkin-page {
  min-height: 100vh;
  background: linear-gradient(to right, #e0ecfa 0%, #f4f6f9 50%, #f6f4fc 100%);

  .watermark-canvas {
    position: fixed;
    left: -9999px;
    top: -9999px;
    pointer-events: none;
  }

  .form-container {
    padding: 30rpx 30rpx 200rpx 30rpx;
  }

  .tips-card {
    display: flex;
    align-items: center;
    background: rgba(59, 85, 152, 0.08);
    border-radius: 16rpx;
    padding: 22rpx 24rpx;
    margin-bottom: 26rpx;

    .tips-text {
      margin-left: 12rpx;
      font-size: 25rpx;
      color: #3b5598;
      line-height: 1.5;
    }
  }

  .form-card {
    background: rgba(255, 255, 255, 0.92);
    border-radius: 20rpx;
    padding: 30rpx;
    margin-bottom: 30rpx;
    backdrop-filter: blur(10px);
    border: 1rpx solid rgba(255, 255, 255, 0.3);

    .card-title {
      display: flex;
      align-items: center;
      margin-bottom: 30rpx;
      padding-bottom: 20rpx;
      border-bottom: 1rpx solid rgba(59, 85, 152, 0.1);

      text {
        margin-left: 10rpx;
        font-size: 32rpx;
        font-weight: 600;
        color: #333;
      }

      .required {
        color: #e64340;
        margin-left: 6rpx;
      }
    }

    .image-upload {
      .image-list {
        display: flex;
        flex-wrap: wrap;
        gap: 24rpx;
        margin-bottom: 20rpx;

        .image-item {
          position: relative;
          width: 200rpx;
          height: 200rpx;
          border-radius: 16rpx;
          overflow: hidden;

          .uploaded-image {
            width: 100%;
            height: 100%;
          }

          .delete-btn {
            position: absolute;
            top: 8rpx;
            right: 8rpx;
            width: 40rpx;
            height: 40rpx;
            background: rgba(0, 0, 0, 0.55);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 2;
          }
        }

        .upload-btn {
          width: 200rpx;
          height: 200rpx;
          border: 2rpx dashed #b8c6e2;
          border-radius: 16rpx;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #f7f9fc;

          .upload-text {
            font-size: 24rpx;
            color: #7c8ba6;
            margin-top: 12rpx;
          }
        }
      }

      .upload-tip {
        font-size: 24rpx;
        color: #999;
        line-height: 1.5;
      }
    }
  }

  .submit-section {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 30rpx;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    border-top: 1rpx solid rgba(0, 0, 0, 0.05);

    .submit-btn {
      width: 100%;
      height: 88rpx;
      background: linear-gradient(135deg, #3b5598 0%, #5a7bcd 100%);
      border-radius: 25rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 32rpx;
      font-weight: 600;
      border: none;
      transition: all 0.3s ease;

      &:disabled {
        opacity: 0.6;
      }

      text {
        margin-left: 10rpx;
      }
    }
  }
}
</style>
