<template>
	<view class="page">
		<!-- 小区信息 -->
		<view class="community-card" v-if="community && community.communityName">
			<u-icon name="map" size="20" color="#3b5598"></u-icon>
			<text class="community-name">{{ community.communityName }}</text>
		</view>

		<!-- 登记表单 -->
		<view class="form-card" v-if="!submitted">
			<view class="form-title">临时车辆登记</view>
			<view class="form-desc">登记后保安可按车牌联系您挪车，请如实填写</view>

			<view class="form-item">
				<text class="label required">车牌号</text>
				<input class="input" v-model="form.plateNo" placeholder="如 宁A·12345（含新能源）" maxlength="10" />
				<text class="recognize-tip" v-if="plateRecognized">已识别您在闸口的车辆，请核对</text>
			</view>

			<view class="form-item">
				<text class="label">您的姓名</text>
				<input class="input" v-model="form.visitorName" placeholder="怎么称呼您" maxlength="20" />
			</view>

			<view class="form-item">
				<text class="label required">联系电话</text>
				<!-- 微信手机号快捷验证（运营商取号，保安端显示"已验证"） -->
				<button class="phone-btn" open-type="getPhoneNumber"
					@getphonenumber="onGetPhoneNumber" v-if="!manualPhone">
					<u-icon :name="phoneCode ? 'checkmark-circle' : 'phone'" size="16" color="#07c160"></u-icon>
					<text class="phone-btn-text">{{ phoneCode ? '已获取微信手机号（推荐）' : '使用微信手机号（推荐）' }}</text>
				</button>
				<view class="phone-manual" @click="manualPhone = true" v-if="!manualPhone && !phoneCode">
					<text class="phone-manual-text">换其他号码，手动填写</text>
				</view>
				<view v-if="manualPhone" class="manual-row">
					<input class="input" v-model="form.visitorPhone" type="number" placeholder="11 位手机号" maxlength="11" />
					<text class="manual-tip" @click="manualPhone = false; form.visitorPhone = ''">改用微信手机号</text>
				</view>
				<text class="warn-tip" v-if="manualPhone">手填号码将标记为"未验证"，请确保可接听</text>
			</view>

			<view class="form-item">
				<text class="label">去哪栋楼</text>
				<input class="input" v-model="form.targetBuilding" placeholder="如 3栋2单元501 / 东门商铺" maxlength="50" />
			</view>

			<view class="form-item">
				<text class="label">来意</text>
				<picker class="picker" :range="reasonTexts" :value="reasonIndex" @change="onReasonChange">
					<view class="picker-text">{{ reasonTexts[reasonIndex] }}</view>
				</picker>
			</view>

			<view class="form-item">
				<text class="label">预计停留</text>
				<picker class="picker" :range="durationTexts" :value="durationIndex" @change="onDurationChange">
					<view class="picker-text">{{ durationTexts[durationIndex] }}</view>
				</picker>
			</view>

			<button class="submit-btn" :loading="submitting" @click="submit">提交登记</button>
		</view>

		<!-- 登记成功凭证 -->
		<view class="success-card" v-if="submitted">
			<u-icon name="checkmark-circle-fill" size="64" color="#07c160"></u-icon>
			<view class="success-title">登记成功</view>
			<view class="success-plate">{{ result.plateNo }}</view>
			<view class="success-row" v-if="result.visitorPhone">
				<text>联系电话：{{ maskPhone(result.visitorPhone) }}{{ result.phoneVerified === 1 ? '（已验证）' : '（未验证）' }}</text>
			</view>
			<view class="success-row">
				<text>登记时间：{{ formatTime(result.createdAt) }}</text>
			</view>
			<view class="success-tip" v-if="result.gateOpened === true">闸门已开启，请缓慢驶入</view>
			<view class="success-tip warn" v-else-if="result.gateOpened === false">闸门未自动开启，请联系门岗放行</view>
			<view class="success-tip" v-else>请示意保安查看登记记录，祝您顺利</view>
		</view>
	</view>
</template>

<script>
	import {
		vehicleCommunityInfo,
		vehicleLatestPlate,
		vehicleRegister
	} from '@/api/list/vehicle'

	const REASONS = ['访客', '装修', '搬家', '送货', '其他']
	const REASON_KEYS = ['visit', 'decoration', 'moving', 'delivery', 'other']
	// 预计停留时长（小时），过夜按次日 8 点
	const DURATIONS = ['1 小时内', '2 小时内', '半天（4 小时）', '当天', '过夜']

	export default {
		data() {
			return {
				communityId: '',
				community: null,
				form: {
					plateNo: '',
					visitorName: '',
					visitorPhone: '',
					targetBuilding: ''
				},
				phoneCode: '',
				plateRecognized: false,
				manualPhone: false,
				reasonIndex: 0,
				durationIndex: 3,
				submitting: false,
				submitted: false,
				result: {},
				reasonTexts: REASONS,
				durationTexts: DURATIONS
			}
		},
		onLoad(options) {
			// 未登录先去登录（手机号验证依赖登录态）
			const token = uni.getStorageSync('token')
			if (!token) {
				uni.navigateTo({
					url: '/pages/login/login'
				})
				return
			}
			// 二维码参数：普通参数 communityId，或小程序码 scene
			let communityId = options.communityId || options.scene || ''
			communityId = decodeURIComponent(communityId).replace(/^.*communityId=/, '')
			this.communityId = communityId
			if (!communityId) {
				uni.showToast({ title: '二维码无效，请联系门岗', icon: 'none' })
				return
			}
			this.loadCommunity()
		},
		methods: {
			loadCommunity() {
				vehicleCommunityInfo(this.communityId).then((res) => {
					this.community = res
					this.loadPlate()
				}).catch(() => {})
			},
			loadPlate() {
				// 预填闸口最近识别车牌（5 分钟窗内最新一条，后端已排除在场登记）；失败静默，不影响手输
				vehicleLatestPlate(this.communityId).then((res) => {
					// 后端空结果经 request wrapper 归一为 {}（truthy），必须判字符串且非空，否则会预填成 [object Object]
					if (typeof res === 'string' && res.trim()) {
						this.form.plateNo = res.trim()
						this.plateRecognized = true
					}
				}).catch(() => {})
			},
			onGetPhoneNumber(e) {
				if (e.detail && e.detail.code) {
					this.phoneCode = e.detail.code
					this.manualPhone = false
					this.form.visitorPhone = ''
				} else if (e.detail && e.detail.errMsg && e.detail.errMsg.indexOf('deny') > -1) {
					uni.showToast({ title: '您拒绝了授权，也可手动填写', icon: 'none' })
				}
			},
			onReasonChange(e) {
				this.reasonIndex = Number(e.detail.value)
			},
			onDurationChange(e) {
				this.durationIndex = Number(e.detail.value)
			},
			buildExpectedLeaveTime() {
				const now = new Date()
				if (this.durationIndex === 4) {
					// 过夜：次日 8 点
					const t = new Date(now.getTime() + 24 * 3600 * 1000)
					t.setHours(8, 0, 0, 0)
					return this.formatDate(t)
				}
				const hours = [1, 2, 4, 12][this.durationIndex] || 12
				return this.formatDate(new Date(now.getTime() + hours * 3600 * 1000))
			},
			formatDate(d) {
				const p = (n) => (n < 10 ? '0' + n : '' + n)
				return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
			},
			formatTime(t) {
				return t ? String(t).replace('T', ' ').substring(0, 19) : '-'
			},
			maskPhone(phone) {
				const s = String(phone || '')
				return s.length === 11 ? s.substring(0, 3) + '****' + s.substring(7) : s
			},
			submit() {
				if (!this.form.plateNo.trim()) {
					uni.showToast({ title: '请填写车牌号', icon: 'none' })
					return
				}
				if (this.manualPhone && !this.form.visitorPhone.trim()) {
					uni.showToast({ title: '请填写联系电话', icon: 'none' })
					return
				}
				this.submitting = true
				vehicleRegister({
					communityId: this.communityId,
					plateNo: this.form.plateNo.trim(),
					visitorName: this.form.visitorName.trim(),
					visitorPhone: this.manualPhone ? this.form.visitorPhone.trim() : '',
					phoneCode: this.phoneCode || '',
					targetBuilding: this.form.targetBuilding.trim(),
					reason: REASON_KEYS[this.reasonIndex],
					expectedLeaveTime: this.buildExpectedLeaveTime()
				}).then((res) => {
					this.result = res
					this.submitted = true
				}).catch(() => {}).finally(() => {
					this.submitting = false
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

	.community-card {
		display: flex;
		align-items: center;
		gap: 12rpx;
		background: #fff;
		border-radius: 16rpx;
		padding: 24rpx;
		margin-bottom: 24rpx;

		.community-name {
			font-size: 30rpx;
			font-weight: 600;
			color: #333;
		}
	}

	.form-card {
		background: #fff;
		border-radius: 16rpx;
		padding: 32rpx 24rpx;

		.form-title {
			font-size: 36rpx;
			font-weight: 600;
			color: #333;
		}

		.form-desc {
			font-size: 24rpx;
			color: #999;
			margin: 8rpx 0 24rpx;
		}
	}

	.form-item {
		margin-bottom: 28rpx;

		.label {
			display: block;
			font-size: 26rpx;
			color: #666;
			margin-bottom: 12rpx;

			&.required::before {
				content: '* ';
				color: #f56c6c;
			}
		}

		.input {
			background: #f5f6fa;
			border-radius: 12rpx;
			padding: 20rpx 24rpx;
			font-size: 28rpx;
		}

		.recognize-tip {
			display: block;
			font-size: 24rpx;
			color: #3b5598;
			margin-top: 10rpx;
		}

		.picker {
			background: #f5f6fa;
			border-radius: 12rpx;
			padding: 20rpx 24rpx;

			.picker-text {
				font-size: 28rpx;
				color: #333;
			}
		}
	}

	.phone-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
		background: #f0fff4 !important;
		border: 1rpx solid #b7eb8f !important;
		border-radius: 12rpx !important;
		padding: 8rpx !important;
		margin: 0 !important;
		line-height: 2.4 !important;

		&::after {
			border: none;
		}

		.phone-btn-text {
			font-size: 28rpx;
			color: #07c160;
		}
	}

	.phone-manual {
		margin-top: 12rpx;

		.phone-manual-text {
			font-size: 24rpx;
			color: #3b5598;
		}
	}

	.manual-row {
		display: flex;
		align-items: center;
		gap: 16rpx;

		.input {
			flex: 1;
		}

		.manual-tip {
			font-size: 24rpx;
			color: #3b5598;
			flex-shrink: 0;
		}
	}

	.warn-tip {
		display: block;
		font-size: 22rpx;
		color: #e6a23c;
		margin-top: 8rpx;
	}

	.submit-btn {
		margin-top: 40rpx;
		background: #3b5598 !important;
		color: #fff !important;
		border-radius: 44rpx !important;
		font-size: 32rpx !important;
	}

	.success-card {
		background: #fff;
		border-radius: 16rpx;
		padding: 64rpx 32rpx;
		display: flex;
		flex-direction: column;
		align-items: center;

		.success-title {
			font-size: 34rpx;
			font-weight: 600;
			color: #333;
			margin-top: 16rpx;
		}

		.success-plate {
			font-size: 56rpx;
			font-weight: 700;
			color: #3b5598;
			margin: 24rpx 0;
		}

		.success-row {
			font-size: 26rpx;
			color: #666;
			margin-top: 8rpx;
		}

		.success-tip {
			font-size: 24rpx;
			color: #999;
			margin-top: 40rpx;

			&.warn {
				color: #e6a23c;
			}
		}
	}
</style>
