<template>
	<view class="page">
		<!-- 顶部筛选 -->
		<view class="filter-bar">
			<picker class="community-picker" :range="communityNames" :value="communityIndex" @change="onCommunityChange">
				<view class="community-picker-text">{{ communityNames[communityIndex] || '选择小区' }}</view>
			</picker>
			<view class="status-tabs">
				<text v-for="tab in statusTabs" :key="tab.value" class="status-tab"
					:class="{ active: status === tab.value }" @click="switchStatus(tab.value)">{{ tab.label }}</text>
			</view>
		</view>

		<!-- 车牌搜索 -->
		<view class="search-bar">
			<input class="search-input" v-model="plate" placeholder="输入车牌搜索（可只输部分）" confirm-type="search"
				@confirm="reload" />
			<button class="search-btn" size="mini" @click="reload">搜索</button>
		</view>

		<!-- 记录列表 -->
		<view class="empty" v-if="!loading && records.length === 0">
			<u-empty text="暂无登记车辆" mode="car"></u-empty>
		</view>

		<view class="card" v-for="item in records" :key="item.id">
			<view class="card-top">
				<text class="plate">{{ item.plateNo }}</text>
				<text class="status" :class="item.status === 1 ? 'in' : 'out'">{{ item.status === 1 ? '在场' : '已离场' }}</text>
			</view>
			<view class="row">
				<text class="row-label">联系人</text>
				<text class="row-value">{{ item.visitorName || '-' }}</text>
				<text class="phone-tag" :class="item.phoneVerified === 1 ? 'verified' : 'unverified'">
					{{ item.phoneVerified === 1 ? '已验证' : '未验证' }}
				</text>
			</view>
			<view class="row">
				<text class="row-label">电话</text>
				<text class="row-value">{{ item.visitorPhone }}</text>
			</view>
			<view class="row">
				<text class="row-label">去向</text>
				<text class="row-value">{{ item.targetBuilding || '-' }}（{{ reasonText(item.reason) }}）</text>
			</view>
			<view class="row">
				<text class="row-label">登记</text>
				<text class="row-value">{{ formatTime(item.createdAt) }}</text>
			</view>
			<view class="row" v-if="item.status === 1 && item.expectedLeaveTime">
				<text class="row-label">预计离</text>
				<text class="row-value">{{ formatTime(item.expectedLeaveTime) }}</text>
			</view>
			<view class="card-actions">
				<button class="action-btn call" size="mini" @click="call(item)">拨打 {{ item.visitorPhone }}</button>
			</view>
		</view>

		<view class="load-more" v-if="hasMore" @click="loadMore">{{ loading ? '加载中...' : '加载更多' }}</view>
	</view>
</template>

<script>
	import {
		vehicleCommunities,
		vehicleList
	} from '@/api/list/vehicle'

	const REASON_MAP = {
		visit: '访客',
		decoration: '装修',
		moving: '搬家',
		delivery: '送货',
		other: '其他'
	}

	export default {
		data() {
			return {
				communities: [],
				communityIndex: 0,
				status: 1,
				plate: '',
				records: [],
				page: 1,
				size: 20,
				hasMore: false,
				loading: false,
				statusTabs: [{
						label: '在场',
						value: 1
					},
					{
						label: '已离场',
						value: 2
					},
					{
						label: '全部',
						value: null
					}
				]
			}
		},
		computed: {
			communityNames() {
				return ['全部小区'].concat(this.communities.map((c) => c.name))
			}
		},
		onLoad() {
			this.loadCommunities()
		},
		onPullDownRefresh() {
			this.reload().finally(() => uni.stopPullDownRefresh())
		},
		methods: {
			loadCommunities() {
				vehicleCommunities().then((list) => {
					this.communities = list || []
					this.reload()
				}).catch(() => {
					// 无权限时提示并停留空列表
					this.records = []
				})
			},
			onCommunityChange(e) {
				this.communityIndex = Number(e.detail.value)
				this.reload()
			},
			switchStatus(value) {
				this.status = value
				this.reload()
			},
			currentCommunityId() {
				return this.communityIndex === 0 ? '' : this.communities[this.communityIndex - 1].id
			},
			reload() {
				this.page = 1
				this.records = []
				this.hasMore = false
				return this.fetch()
			},
			loadMore() {
				this.page += 1
				this.fetch()
			},
			fetch() {
				this.loading = true
				const params = {
					page: this.page,
					size: this.size,
					status: this.status,
					plateNo: this.plate.trim()
				}
				const communityId = this.currentCommunityId()
				if (communityId) {
					params.communityId = communityId
				}
				return vehicleList(params).then((res) => {
					const list = (res && res.records) || []
					this.records = this.page === 1 ? list : this.records.concat(list)
					this.hasMore = this.records.length < ((res && res.total) || 0)
				}).catch(() => {}).finally(() => {
					this.loading = false
				})
			},
			reasonText(reason) {
				return REASON_MAP[reason] || '访客'
			},
			formatTime(t) {
				return t ? String(t).replace('T', ' ').substring(0, 16) : '-'
			},
			call(item) {
				if (!item.visitorPhone) {
					uni.showToast({ title: '该记录无电话', icon: 'none' })
					return
				}
				uni.makePhoneCall({
					phoneNumber: String(item.visitorPhone),
					fail: () => {}
				})
			}
		}
	}
</script>

<style lang="scss" scoped>
	.page {
		min-height: 100vh;
		background: #f5f6fa;
		padding: 24rpx;
		box-sizing: border-box;
	}

	.filter-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: #fff;
		border-radius: 16rpx;
		padding: 20rpx 24rpx;
		margin-bottom: 20rpx;

		.community-picker {
			background: #f5f6fa;
			border-radius: 10rpx;
			padding: 10rpx 20rpx;

			.community-picker-text {
				font-size: 26rpx;
				color: #333;
			}
		}

		.status-tabs {
			display: flex;
			gap: 8rpx;

			.status-tab {
				font-size: 26rpx;
				color: #666;
				padding: 10rpx 20rpx;
				border-radius: 10rpx;

				&.active {
					background: #3b5598;
					color: #fff;
				}
			}
		}
	}

	.search-bar {
		display: flex;
		gap: 16rpx;
		margin-bottom: 20rpx;

		.search-input {
			flex: 1;
			background: #fff;
			border-radius: 12rpx;
			padding: 18rpx 24rpx;
			font-size: 28rpx;
		}

		.search-btn {
			background: #3b5598 !important;
			color: #fff !important;
			border-radius: 12rpx !important;
		}
	}

	.card {
		background: #fff;
		border-radius: 16rpx;
		padding: 24rpx;
		margin-bottom: 20rpx;

		.card-top {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 16rpx;

			.plate {
				font-size: 38rpx;
				font-weight: 700;
				color: #333;
			}

			.status {
				font-size: 24rpx;
				padding: 4rpx 16rpx;
				border-radius: 8rpx;

				&.in {
					color: #07c160;
					background: #f0fff4;
				}

				&.out {
					color: #999;
					background: #f5f5f5;
				}
			}
		}
	}

	.row {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-top: 8rpx;

		.row-label {
			font-size: 24rpx;
			color: #999;
			flex-shrink: 0;
		}

		.row-value {
			font-size: 26rpx;
			color: #333;
		}

		.phone-tag {
			font-size: 20rpx;
			padding: 2rpx 12rpx;
			border-radius: 6rpx;

			&.verified {
				color: #07c160;
				background: #f0fff4;
			}

			&.unverified {
				color: #e6a23c;
				background: #fdf6ec;
			}
		}
	}

	.card-actions {
		display: flex;
		gap: 16rpx;
		margin-top: 20rpx;

		.action-btn {
			flex: 1;
			border-radius: 10rpx !important;
			font-size: 26rpx !important;

			&.call {
				background: #07c160 !important;
				color: #fff !important;
			}

			&.leave {
				background: #f5f6fa !important;
				color: #666 !important;
			}
		}
	}

	.empty {
		padding-top: 120rpx;
	}

	.load-more {
		text-align: center;
		font-size: 26rpx;
		color: #999;
		padding: 24rpx 0 48rpx;
	}
</style>
