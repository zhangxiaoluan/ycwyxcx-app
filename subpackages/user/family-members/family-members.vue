<template>
  <view class="family-members-page">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="header-title">家庭成员</text>
      <text class="header-desc">管理您的家庭成员信息</text>
    </view>

    <!-- 成员列表 -->
    <view class="content">
      <view class="members-list" v-if="familyMembers.length > 0">
        <view
          class="member-card"
          v-for="(member, index) in familyMembers"
          :key="member.id"
        >
          <view class="card-main">
            <!-- 头像 -->
            <view class="member-avatar">
              <image
                v-if="member.avatar"
                :src="member.avatar"
                class="avatar-img"
                mode="aspectFill"
              />
              <view v-else class="avatar-default">
                <text class="avatar-letter">{{ member.name ? member.name.charAt(0) : '?' }}</text>
              </view>
            </view>

            <!-- 信息 -->
            <view class="member-info">
              <view class="info-top">
                <text class="member-name">{{ member.name }}</text>
                <view class="relation-tag">
                  <text>{{ member.relation }}</text>
                </view>
              </view>
              <view class="info-bottom" @click="callPhone(member.phone)">
                <u-icon name="phone-fill" size="12" color="#999" />
                <text class="member-phone">{{ formatPhone(member.phone) }}</text>
              </view>
            </view>
          </view>

          <!-- 操作 -->
          <view class="card-actions">
            <view class="action-item edit" @click="editMember(member)">
              <u-icon name="edit-pen" size="16" color="#3b5598" />
              <text>编辑</text>
            </view>
            <view class="action-divider" />
            <view class="action-item delete" @click="deleteMember(index)">
              <u-icon name="trash" size="16" color="#f5222d" />
              <text>删除</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-else>
        <view class="empty-icon">
          <u-icon name="account-fill" size="80" color="#d0d8e8" />
        </view>
        <text class="empty-text">暂无家庭成员</text>
        <text class="empty-desc">添加家庭成员，方便统一管理</text>
      </view>
    </view>

    <!-- 底部添加按钮 -->
    <view class="fab-container">
      <button class="fab-button" @click="addMember">
        <u-icon name="plus" size="18" color="#fff" />
        <text>添加成员</text>
      </button>
    </view>

    <!-- 添加/编辑成员弹窗 -->
    <u-modal
      :show="showMemberModal"
      :title="isEditing ? '编辑成员' : '添加成员'"
      @confirm="saveMember"
      @cancel="cancelMember"
      :showConfirmButton="true"
      :showCancelButton="true"
      confirmText="保存"
      cancelText="取消"
      :confirmColor="'#3b5598'"
    >
      <view class="modal-form">
        <!-- 头像 -->
        <view class="form-item avatar-item">
          <view class="avatar-upload" @click="chooseAvatar">
            <image
              v-if="memberForm.avatar"
              :src="memberForm.avatar"
              class="avatar-preview"
              mode="aspectFill"
            />
            <view v-else class="avatar-placeholder">
              <u-icon name="camera-fill" size="28" color="#c0c8d8" />
              <text class="placeholder-text">点击上传头像</text>
            </view>
          </view>
        </view>

        <!-- 姓名 -->
        <view class="form-item">
          <view class="input-wrap">
            <u-icon name="account" size="16" color="#999" class="input-icon" />
            <input
              v-model="memberForm.name"
              class="form-input"
              placeholder="请输入成员姓名"
              maxlength="10"
            />
          </view>
        </view>

        <!-- 关系 -->
        <view class="form-item">
          <picker :range="relationOptions" range-key="label" @change="onRelationChange">
            <view class="input-wrap picker-wrap">
              <u-icon name="tags" size="16" color="#999" class="input-icon" />
              <text class="picker-text" :class="{ 'placeholder': !memberForm.relation }">
                {{ memberForm.relation || '请选择关系' }}
              </text>
              <u-icon name="arrow-right" size="14" color="#ccc" class="arrow-icon" />
            </view>
          </picker>
        </view>

        <!-- 手机号 -->
        <view class="form-item">
          <view class="input-wrap">
            <u-icon name="phone" size="16" color="#999" class="input-icon" />
            <input
              v-model="memberForm.phone"
              class="form-input"
              placeholder="请输入手机号"
              type="number"
              maxlength="11"
            />
          </view>
        </view>
      </view>
    </u-modal>
  </view>
</template>

<script>
import { getFamilyMemberList, addFamilyMember, updateFamilyMember, deleteFamilyMember } from "@/api/list/family-members";
import { uploadFile } from "@/api/list/upload";

export default {
  data() {
    return {
      familyMembers: [],
      showMemberModal: false,
      isEditing: false,
      currentMemberId: null,
      memberForm: {
        name: '',
        relation: '',
        phone: '',
        avatar: ''
      },
      relationOptions: [
        { label: '配偶', value: 'spouse' },
        { label: '子女', value: 'child' },
        { label: '父母', value: 'parent' },
        { label: '兄弟姐妹', value: 'sibling' },
        { label: '其他', value: 'other' }
      ]
    }
  },

  onLoad() {
    this.getFamilyMembers()
  },

  methods: {
    async getFamilyMembers() {
      try {
        const res = await getFamilyMemberList()
        this.familyMembers = Array.isArray(res) ? res : []
      } catch (err) {
        console.error('获取家庭成员失败:', err)
        uni.showToast({ title: '获取列表失败', icon: 'none' })
      }
    },

    addMember() {
      this.isEditing = false
      this.currentMemberId = null
      this.resetForm()
      this.showMemberModal = true
    },

    editMember(member) {
      this.isEditing = true
      this.currentMemberId = member.id
      this.memberForm = {
        name: member.name,
        relation: member.relation,
        phone: member.phone,
        avatar: member.avatar
      }
      this.showMemberModal = true
    },

    deleteMember(index) {
      const member = this.familyMembers[index]
      uni.showModal({
        title: '确认删除',
        content: `确定要删除 "${member.name}" 吗？`,
        confirmColor: '#f5222d',
        success: async (res) => {
          if (!res.confirm) return
          uni.showLoading({ title: '删除中...' })
          try {
            await deleteFamilyMember(member.id)
            this.familyMembers.splice(index, 1)
            uni.hideLoading()
            // hideLoading 会关闭同层 toast，延迟后再弹提示
            setTimeout(() => {
              uni.showToast({ title: '删除成功', icon: 'success' })
            }, 150)
          } catch (err) {
            uni.hideLoading()
            console.error('删除家庭成员失败:', err)
            setTimeout(() => {
              uni.showToast({ title: (err && err.message) || '删除失败', icon: 'none' })
            }, 150)
          }
        }
      })
    },

    async saveMember() {
      if (!this.validateForm()) {
        return
      }

      uni.showLoading({ title: '保存中...' })
      try {
        const payload = {
          name: this.memberForm.name,
          relation: this.memberForm.relation,
          phone: this.memberForm.phone,
          avatar: this.memberForm.avatar
        }

        if (this.isEditing) {
          await updateFamilyMember(this.currentMemberId, payload)
          const index = this.familyMembers.findIndex(m => m.id === this.currentMemberId)
          if (index !== -1) {
            this.familyMembers[index] = {
              ...this.familyMembers[index],
              ...payload,
              id: this.currentMemberId
            }
          }
        } else {
          const res = await addFamilyMember(payload)
          if (res) {
            this.familyMembers.unshift(res)
          }
        }
        const tip = this.isEditing ? '更新成功' : '添加成功'
        this.showMemberModal = false
        uni.hideLoading()
        setTimeout(() => {
          uni.showToast({ title: tip, icon: 'success' })
        }, 150)
      } catch (err) {
        console.error('保存失败:', err)
        uni.hideLoading()
        setTimeout(() => {
          uni.showToast({ title: (err && err.message) || '保存失败', icon: 'none' })
        }, 150)
      }
    },

    cancelMember() {
      this.showMemberModal = false
    },

    resetForm() {
      this.memberForm = {
        name: '',
        relation: '',
        phone: '',
        avatar: ''
      }
    },

    validateForm() {
      if (!this.memberForm.name.trim()) {
        uni.showToast({ title: '请输入姓名', icon: 'none' })
        return false
      }
      if (!this.memberForm.relation) {
        uni.showToast({ title: '请选择关系', icon: 'none' })
        return false
      }
      if (!this.memberForm.phone.trim()) {
        uni.showToast({ title: '请输入手机号', icon: 'none' })
        return false
      }
      if (!/^1[3-9]\d{9}$/.test(this.memberForm.phone.trim())) {
        uni.showToast({ title: '手机号格式不正确', icon: 'none' })
        return false
      }
      return true
    },

    onRelationChange(e) {
      const index = e.detail.value
      this.memberForm.relation = this.relationOptions[index].label
    },

    chooseAvatar() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const tempFilePath = res.tempFilePaths[0]
          // 先展示临时图
          this.memberForm.avatar = tempFilePath
          // 上传到服务器
          this.uploadAvatar(tempFilePath)
        }
      })
    },

    async uploadAvatar(filePath) {
      uni.showLoading({ title: '上传中...' })
      try {
        const res = await uploadFile(filePath)
        if (res.code == 200 || res.code == '200') {
          // 用服务器永久 URL 替换临时路径
          this.memberForm.avatar = res.url
          uni.showToast({ title: '上传成功', icon: 'success' })
        } else {
          uni.showToast({ title: res.message || '上传失败', icon: 'none' })
        }
      } catch (err) {
        console.error('上传失败:', err)
        uni.showToast({ title: '上传失败', icon: 'none' })
      } finally {
        uni.hideLoading()
      }
    },

    formatPhone(phone) {
      if (!phone || phone.length !== 11) return phone
      return phone.replace(/(\d{3})(\d{4})(\d{4})/, '$1 $2 $3')
    },

    callPhone(phone) {
      if (!phone) return
      uni.makePhoneCall({ phoneNumber: phone })
    }
  }
}
</script>

<style lang="scss">
.family-members-page {
  background: #f5f7fa;
  min-height: 100vh;
  padding-bottom: 140rpx;

  // 页面头部
  .page-header {
    background: linear-gradient(135deg, #3b5598 0%, #4a6bb5 100%);
    padding: 40rpx 35rpx 60rpx;
    color: white;

    .header-title {
      display: block;
      font-size: 40rpx;
      font-weight: 600;
      margin-bottom: 10rpx;
    }

    .header-desc {
      display: block;
      font-size: 26rpx;
      color: rgba(255, 255, 255, 0.75);
    }
  }

  // 内容区
  .content {
    padding: 0 30rpx;
    margin-top: -30rpx;

    .members-list {
      .member-card {
        background: white;
        border-radius: 20rpx;
        margin-bottom: 24rpx;
        overflow: hidden;
        box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.06);

        .card-main {
          display: flex;
          align-items: center;
          padding: 30rpx;

          .member-avatar {
            margin-right: 24rpx;
            flex-shrink: 0;

            .avatar-img {
              width: 100rpx;
              height: 100rpx;
              border-radius: 50%;
              background: #f0f2f5;
            }

            .avatar-default {
              width: 100rpx;
              height: 100rpx;
              border-radius: 50%;
              background: linear-gradient(135deg, #3b5598 0%, #5a7bc8 100%);
              display: flex;
              align-items: center;
              justify-content: center;

              .avatar-letter {
                color: white;
                font-size: 40rpx;
                font-weight: 600;
              }
            }
          }

          .member-info {
            flex: 1;
            min-width: 0;

            .info-top {
              display: flex;
              align-items: center;
              margin-bottom: 12rpx;

              .member-name {
                font-size: 32rpx;
                font-weight: 600;
                color: #333;
                margin-right: 16rpx;
              }

              .relation-tag {
                background: #eef2ff;
                padding: 4rpx 16rpx;
                border-radius: 20rpx;

                text {
                  font-size: 22rpx;
                  color: #3b5598;
                }
              }
            }

            .info-bottom {
              display: flex;
              align-items: center;

              .member-phone {
                font-size: 26rpx;
                color: #999;
                margin-left: 8rpx;
              }
            }
          }
        }

        .card-actions {
          display: flex;
          border-top: 1rpx solid #f0f0f0;
          height: 88rpx;

          .action-item {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8rpx;

            text {
              font-size: 26rpx;
              color: #666;
            }

            &:active {
              background: #f8f9fa;
            }
          }

          .action-divider {
            width: 1rpx;
            background: #f0f0f0;
            margin: 20rpx 0;
          }
        }
      }
    }

    // 空状态
    .empty-state {
      text-align: center;
      padding: 120rpx 40rpx;

      .empty-icon {
        margin-bottom: 30rpx;
      }

      .empty-text {
        display: block;
        font-size: 32rpx;
        color: #333;
        font-weight: 600;
        margin-bottom: 12rpx;
      }

      .empty-desc {
        display: block;
        font-size: 26rpx;
        color: #999;
        margin-bottom: 50rpx;
      }
    }
  }

  // 悬浮添加按钮
  .fab-container {
    position: fixed;
    bottom: 40rpx;
    left: 50%;
    transform: translateX(-50%);
    z-index: 1000;

    .fab-button {
      background: linear-gradient(135deg, #3b5598 0%, #4a6bb5 100%);
      color: white;
      border: none;
      border-radius: 50rpx;
      height: 90rpx;
      padding: 0 50rpx;
      display: flex;
      align-items: center;
      gap: 12rpx;
      box-shadow: 0 8rpx 24rpx rgba(59, 85, 152, 0.35);
      font-size: 28rpx;
      font-weight: 600;
    }
  }

  // 弹窗表单
  .modal-form {
    width: 100%;
    padding: 10rpx 0;

    .form-item {
      margin-bottom: 24rpx;

      &.avatar-item {
        display: flex;
        justify-content: center;
        margin-bottom: 30rpx;

        .avatar-upload {
          position: relative;

          .avatar-preview {
            width: 160rpx;
            height: 160rpx;
            border-radius: 50%;
            border: 4rpx solid #f0f2f5;
          }

          .avatar-placeholder {
            width: 160rpx;
            height: 160rpx;
            border-radius: 50%;
            background: #f5f7fa;
            border: 2rpx dashed #d0d8e8;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;

            .placeholder-text {
              font-size: 22rpx;
              color: #999;
              margin-top: 8rpx;
            }
          }
        }
      }

      .input-wrap {
        display: flex;
        align-items: center;
        height: 88rpx;
        background: #f8f9fa;
        border-radius: 12rpx;
        padding: 0 24rpx;
        border: 2rpx solid transparent;
        transition: all 0.2s;

        &:focus-within {
          background: white;
          border-color: #3b5598;
        }

        .input-icon {
          margin-right: 16rpx;
          flex-shrink: 0;
        }

        .form-input {
          flex: 1;
          height: 100%;
          font-size: 28rpx;
          color: #333;
          background: transparent;
        }

        .arrow-icon {
          flex-shrink: 0;
        }
      }

      .picker-wrap {
        justify-content: space-between;

        .picker-text {
          flex: 1;
          font-size: 28rpx;
          color: #333;

          &.placeholder {
            color: #999;
          }
        }
      }
    }
  }
}
</style>
