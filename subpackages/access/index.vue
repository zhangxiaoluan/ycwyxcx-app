<template>
  <view class="access-page">
    <!-- 分组切换（多套房屋/小区公共门时显示） -->
    <view class="building-nav" v-if="groups.length > 1">
      <scroll-view class="building-scroll" scroll-x :show-scrollbar="false">
        <view
          class="building-item"
          :class="{ active: currentGroupKey === group.key }"
          v-for="group in groups"
          :key="group.key"
          @click="selectGroup(group.key)"
        >
          <text class="building-text">{{ group.buildingName }}</text>
        </view>
      </scroll-view>
    </view>

    <!-- 当前楼栋名（单栋时不显示切换栏，显示标题） -->
    <view class="single-building" v-if="groups.length === 1">
      <text class="single-building-name">{{ groups[0].buildingName }}</text>
    </view>

    <!-- 门卡片列表 -->
    <view class="door-list">
      <view class="door-card" v-for="door in currentDoors" :key="door.id">
        <view class="door-info">
          <text class="door-name">{{ door.name }}</text>
          <text class="door-status" :class="isOnline(door) ? 'online' : 'offline'">
            {{ isOnline(door) ? '● 在线' : '● 离线' }}
          </text>
        </view>
        <!-- 物业人员：全部门禁，可开门/关门/常开/恢复 -->
        <view class="door-actions" v-if="isProperty">
          <view
            class="control-btn"
            :class="{ primary: item.action === 'open' }"
            v-for="item in propertyActions"
            :key="item.action"
            @click="handlePropertyControl(door, item.action)"
          >
            <text class="control-btn-text">{{ item.label }}</text>
          </view>
        </view>

        <!-- 业主/家人/租客：仅开门 -->
        <view
          v-else
          class="open-btn"
          :class="{ loading: openingDoorId === door.id, disabled: isCooling(door) }"
          @click="handleOpen(door)"
        >
          <text class="open-btn-text" v-if="openingDoorId === door.id">···</text>
          <text class="open-btn-text" v-else-if="isCooling(door)">{{ remainSeconds(door) }}s</text>
          <text class="open-btn-text" v-else>开门</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-if="!loading && groups.length === 0">
        <text class="empty-icon">🔓</text>
        <text class="empty-text">暂无可开的门</text>
        <text class="empty-desc">{{
          isProperty
            ? '系统内暂无启用的门禁设备，请先在物业后台同步设备'
            : '绑定房屋并审核通过后，即可远程开启所在楼栋的单元门；小区大门对所有审核通过的住户开放'
        }}</text>
        <view class="empty-action" v-if="!isProperty" @click="goBindHouse">
          <text class="empty-action-text">去绑定房屋</text>
        </view>
      </view>

      <!-- 加载状态 -->
      <view class="loading-state" v-if="loading">
        <text>加载中...</text>
      </view>
    </view>

    <!-- 底部提示 -->
    <view class="footer-tip" v-if="groups.length > 0">
      <text>点击开门后门锁开启数秒，请及时通行</text>
    </view>
  </view>
</template>

<script>
import { myDoors, openDoor, isPropertyUser, controlDoor } from '../../api/list/access'

export default {
  name: 'access-index',
  data() {
    return {
      groups: [],           // 分组门列表：小区公共门(scope=2) + 各楼栋单元门
      currentGroupKey: '',  // 当前选中分组 key（小区公共门 buildingId 为 null，用 key 区分）
      loading: false,
      openingDoorId: '',    // 正在开门的门ID（防重复点击）
      cooldownUntil: {},    // 开门冷却：doorId -> 冷却截止时间戳（30秒一次）
      nowTick: 0,           // 每秒心跳，驱动倒计时刷新
      isProperty: false,    // 是否物业人员：可见全部门并可控制
      controllingKey: '',   // 正在控制的门+动作（防重复点击）
      propertyActions: [
        { action: 'open', label: '开门' },
        { action: 'close', label: '关门' },
        { action: 'always_open', label: '常开' },
        { action: 'resume', label: '恢复' }
      ]
    }
  },

  computed: {
    // 当前分组的门
    currentDoors() {
      const group = this.groups.find(g => g.key === this.currentGroupKey)
      return group ? group.doors : []
    }
  },

  onLoad() {
    // 每秒心跳驱动冷却倒计时刷新
    this.cooldownTimer = setInterval(() => {
      this.nowTick++
    }, 1000)
  },

  onShow() {
    // 每次进入页面刷新（绑定状态可能变化、在线状态可能更新）
    this.loadDoors()
  },

  onUnload() {
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer)
      this.cooldownTimer = null
    }
  },

  methods: {
    // 后端开启了 write_numbers_as_strings，数字字段是字符串
    isOnline(door) {
      return Number(door.online) === 1
    },

    // 开门 30 秒冷却：防止频繁点开门（后端另有 10 秒频控兜底）
    isCooling(door) {
      const tick = this.nowTick // 触发每秒重渲染
      const until = this.cooldownUntil[door.id]
      return !!until && until > Date.now()
    },

    remainSeconds(door) {
      const tick = this.nowTick
      const until = this.cooldownUntil[door.id] || 0
      return Math.max(0, Math.ceil((until - Date.now()) / 1000))
    },

    startCooldown(door) {
      this.$set(this.cooldownUntil, door.id, Date.now() + 30 * 1000)
    },

    async loadDoors() {
      try {
        this.loading = true
        const [response, property] = await Promise.all([
          myDoors(),
          isPropertyUser().catch(() => false)
        ])
        // 后端返回 { property: true/false }
        this.isProperty = !!(property && property.property === true)
        // 小区公共门分组没有 buildingId，生成稳定 key 供切换使用
        this.groups = (response || []).map((group, index) => ({
          ...group,
          key: Number(group.scope) === 2 ? `community-${index}` : `building-${group.buildingId}`
        }))
        // 默认选中第一个分组（后端已把小区大门排在前面）
        if (this.groups.length > 0) {
          const exists = this.groups.some(g => g.key === this.currentGroupKey)
          if (!exists) {
            this.currentGroupKey = this.groups[0].key
          }
        }
      } catch (error) {
        // 失败提示由 request.js 统一处理
        console.error('加载门禁列表失败', error)
      } finally {
        this.loading = false
      }
    },

    selectGroup(key) {
      if (this.currentGroupKey === key) return
      this.currentGroupKey = key
    },

    handleOpen(door) {
      if (this.openingDoorId) return
      if (this.isCooling(door)) {
        uni.showToast({ title: `操作太频繁，${this.remainSeconds(door)} 秒后再试`, icon: 'none' })
        return
      }
      // 离线状态只做提醒，不阻止开门。厂商语义：设备首次成功通信后才会变为"在线"，
      // 若直接禁用，新同步的设备会全部不可点。
      if (!this.isOnline(door)) {
        uni.showModal({
          title: '门禁显示离线',
          content: '该门禁暂未通信成功，仍要尝试开门吗？',
          confirmText: '尝试开门',
          success: (res) => {
            if (res.confirm) {
              this.doOpen(door)
            }
          }
        })
        return
      }
      this.doOpen(door)
    },

    doOpen(door) {
      uni.showLoading({ title: '正在开门', mask: true })
      this.openingDoorId = door.id
      this.startCooldown(door)
      openDoor(door.id).then(() => {
        uni.hideLoading()
        uni.showToast({ title: '门已开启，请通行', icon: 'success' })
      }).catch(error => {
        // 业务失败信息由 request.js 统一 toast（后端 message，如"操作太频繁,请稍后再试"）
        uni.hideLoading()
        console.error('开门失败', error)
        // 开门失败后刷新在线状态（可能设备已离线）
        this.loadDoors()
      }).finally(() => {
        this.openingDoorId = ''
      })
    },

    // 物业控制：开门/关门/常开/恢复（可操作所有门）
    handlePropertyControl(door, action) {
      if (this.controllingKey) return
      this.controllingKey = door.id + ':' + action
      const tips = {
        open: '门已开启，请通行',
        close: '门已关闭',
        always_open: '已设为常开',
        resume: '已恢复正常'
      }
      uni.showLoading({ title: '操作中', mask: true })
      controlDoor(door.id, action).then(() => {
        uni.hideLoading()
        uni.showToast({ title: tips[action] || '操作成功', icon: 'success' })
      }).catch(error => {
        // 失败提示由 request.js 统一 toast
        uni.hideLoading()
        console.error('门禁控制失败', error)
        this.loadDoors()
      }).finally(() => {
        this.controllingKey = ''
      })
    },

    goBindHouse() {
      uni.navigateTo({ url: '/subpackages/user/house-binding/house-binding' })
    }
  }
}
</script>

<style scoped>
.access-page {
  min-height: 100vh;
  background: #f6f7fb;
  padding-bottom: 40rpx;
}

/* 楼栋切换 */
.building-nav {
  background: #fff;
  padding: 16rpx 24rpx 8rpx;
}

.building-scroll {
  white-space: nowrap;
}

.building-item {
  display: inline-block;
  padding: 10rpx 32rpx;
  margin-right: 16rpx;
  background: #eef0f5;
  border-radius: 32rpx;
}

.building-item.active {
  background: #3b5598;
}

.building-item.active .building-text {
  color: #fff;
}

.building-text {
  font-size: 26rpx;
  color: #666;
}

/* 单楼栋标题 */
.single-building {
  background: #fff;
  padding: 24rpx 32rpx 8rpx;
}

.single-building-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}

/* 门卡片 */
.door-list {
  padding: 24rpx;
}

.door-card {
  background: #fff;
  border-radius: 28rpx;
  padding: 32rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.05);
  margin-bottom: 20rpx;
}

.door-info {
  display: flex;
  flex-direction: column;
}

.door-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}

.door-status {
  font-size: 22rpx;
  margin-top: 8rpx;
}

.door-status.online {
  color: #18a058;
}

.door-status.offline {
  color: #999;
}

/* 开门按钮 */
.open-btn {
  width: 112rpx;
  height: 112rpx;
  border-radius: 50%;
  background: #3b5598;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 20rpx rgba(59, 85, 152, 0.35);
}

.open-btn.disabled {
  background: #c4cad6;
  box-shadow: none;
}

.open-btn.loading {
  opacity: 0.7;
}

.open-btn-text {
  color: #fff;
  font-size: 28rpx;
  font-weight: 600;
}

/* 物业操作按钮组（开门/关门/常开/恢复） */
.door-actions {
  width: 224rpx;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}

.control-btn {
  width: 104rpx;
  height: 60rpx;
  margin-bottom: 12rpx;
  border-radius: 12rpx;
  background: #eef2fa;
  display: flex;
  align-items: center;
  justify-content: center;
}

.control-btn.primary {
  background: #3b5598;
}

.control-btn-text {
  font-size: 24rpx;
  color: #3b5598;
}

.control-btn.primary .control-btn-text {
  color: #fff;
  font-weight: 600;
}

/* 空状态 */
.empty-state {
  background: #fff;
  border-radius: 28rpx;
  padding: 80rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-icon {
  font-size: 80rpx;
  margin-bottom: 24rpx;
}

.empty-text {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}

.empty-desc {
  font-size: 24rpx;
  color: #999;
  margin-top: 16rpx;
  text-align: center;
  line-height: 1.6;
}

.empty-action {
  margin-top: 40rpx;
  padding: 18rpx 64rpx;
  background: #3b5598;
  border-radius: 40rpx;
}

.empty-action-text {
  color: #fff;
  font-size: 28rpx;
}

/* 加载状态 */
.loading-state {
  text-align: center;
  color: #999;
  font-size: 26rpx;
  padding: 60rpx 0;
}

/* 底部提示 */
.footer-tip {
  text-align: center;
  color: #999;
  font-size: 22rpx;
  margin-top: 20rpx;
}
</style>
