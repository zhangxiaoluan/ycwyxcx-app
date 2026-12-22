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
				<view class="label-row">
					<text class="label required">车牌号</text>
					<view class="re-fetch" @click="onRefreshPlate">
						<u-icon name="reload" size="13" color="#2f5cd6"></u-icon>
						<text class="re-fetch-text">{{ plateLoading ? '识别中...' : '重新获取识别车牌' }}</text>
					</view>
				</view>
				<input class="plate-box" :class="isGreenPlate(form.plateNo) ? 'plate-green' : 'plate-blue'"
					v-model="form.plateNo" placeholder="请输入车牌号" maxlength="10"
					:placeholder-style="'font-size:34rpx;font-weight:400;letter-spacing:2rpx;' + (isGreenPlate(form.plateNo) ? 'color:rgba(16,60,16,.4)' : 'color:rgba(255,255,255,.6)')" />
				<text class="recognize-tip" v-if="plateRecognized">已识别您在闸口的车辆，请核对</text>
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

			<button class="submit-btn" :loading="submitting" @click="submit">提交登记</button>
		</view>

		<!-- 登记成功凭证 -->
		<view class="success-card" v-if="submitted">
			<u-icon name="checkmark-circle-fill" size="64" color="#07c160"></u-icon>
			<view class="success-title">登记成功</view>
			<view class="success-plate plate-box" :class="isGreenPlate(result.plateNo) ? 'plate-green' : 'plate-blue'">{{ result.plateNo }}</view>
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

		<!-- 提交前车牌确认弹窗：防止预填或手输有误直接登记到车场平台 -->
		<view class="confirm-mask" v-if="confirmVisible" @click="cancelConfirm">
			<view class="confirm-dialog" @click.stop>
				<view class="confirm-title">请确认车牌号</view>
				<view class="confirm-sub">闸机将按此车牌登记放行，请核对是否与爱车一致</view>
				<view class="confirm-plate plate-box" :class="isGreenPlate(form.plateNo.trim()) ? 'plate-green' : 'plate-blue'">{{ form.plateNo.trim() }}</view>
				<view class="confirm-actions">
					<button class="c-btn cancel" @click="cancelConfirm">取消修改</button>
					<button class="c-btn ok" :loading="submitting" :disabled="submitting" @click="confirmSubmit">确认提交</button>
				</view>
			</view>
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

	export default {
		data() {
			return {
				communityId: '',
				community: null,
				form: {
					plateNo: '',
					visitorPhone: '',
					targetBuilding: ''
				},
				phoneCode: '',
				plateRecognized: false,
				plateLoading: false,
				manualPhone: false,
				reasonIndex: 0,
				submitting: false,
				confirmVisible: false,
				submitted: false,
				result: {},
				reasonTexts: REASONS
			}
		},
		onLoad(options) {
			// 访客免登录：扫码直接填表，手机号走微信授权按钮验证（不依赖登录态）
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
			loadPlate(manual) {
				// 预填闸口近 60 秒临停识别车牌（后端已排除在场登记及月租等固定车）；自动预填失败静默，手动点击给提示
				if (this.plateLoading) return
				this.plateLoading = true
				vehicleLatestPlate(this.communityId).then((res) => {
					// 后端空结果经 request wrapper 归一为 {}（truthy），必须判字符串且非空，否则会预填成 [object Object]
					if (typeof res === 'string' && res.trim()) {
						this.form.plateNo = res.trim()
						this.plateRecognized = true
						if (manual) uni.showToast({ title: '已获取最新识别车牌', icon: 'none' })
					} else if (manual) {
						uni.showToast({ title: '暂未获取到临停识别记录，请手动输入', icon: 'none' })
					}
				}).catch(() => {
					if (manual) uni.showToast({ title: '获取失败，请稍后重试或手动输入', icon: 'none' })
				}).finally(() => {
					this.plateLoading = false
				})
			},
			onRefreshPlate() {
				this.loadPlate(true)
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
			// 新能源牌（8 位）绿牌样式，普通牌（7 位）蓝牌样式
			isGreenPlate(plate) {
				const pure = String(plate || '').replace(/[\s·]/g, '')
				return pure.length >= 8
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
				this.confirmVisible = true
			},
			cancelConfirm() {
				if (this.submitting) return
				this.confirmVisible = false
			},
			confirmSubmit() {
				if (this.submitting) return
				this.submitting = true
				vehicleRegister({
					communityId: this.communityId,
					plateNo: this.form.plateNo.trim(),
					visitorPhone: this.manualPhone ? this.form.visitorPhone.trim() : '',
					phoneCode: this.phoneCode || '',
					targetBuilding: this.form.targetBuilding.trim(),
					reason: REASON_KEYS[this.reasonIndex]
				}).then((res) => {
					this.confirmVisible = false
					this.result = res
					this.submitted = true
				}).catch(() => {
					// 失败留在确认弹窗或回到表单，不关闭弹窗方便核对后重试
				}).finally(() => {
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

	/* 车牌样式：蓝牌白字 / 新能源绿牌（8 位自动切换） */
	.plate-box {
		height: 110rpx;
		border-radius: 12rpx;
		padding: 0 24rpx;
		font-size: 52rpx;
		font-weight: 700;
		letter-spacing: 6rpx;
		text-align: center;
		box-sizing: border-box;
		border: 3rpx solid #fff;
		outline: 2rpx solid rgba(0, 0, 0, 0.12);
	}

	.plate-blue {
		color: #fff;
		background: #2f5cd6;
	}

	.plate-green {
		/* 用户选配色：顶部白 → 中部浅绿 → 底部亮绿（竖向渐变），黑字 */
		color: #101010;
		background: linear-gradient(180deg, #f5f5f5 0%, #a5d6a7 50%, #00c853 100%);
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

		.label-row {
			display: flex;
			justify-content: space-between;
			align-items: center;
			margin-bottom: 12rpx;

			.label { margin-bottom: 0; }

			.re-fetch {
				display: flex;
				align-items: center;
				padding: 4rpx 8rpx;

				.re-fetch-text {
					font-size: 24rpx;
					color: #2f5cd6;
					margin-left: 6rpx;
				}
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

	/* 提交前车牌确认弹窗 */
	.confirm-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 999;
	}

	.confirm-dialog {
		width: 600rpx;
		background: #fff;
		border-radius: 20rpx;
		padding: 40rpx 32rpx 32rpx;
		box-sizing: border-box;

		.confirm-title {
			font-size: 34rpx;
			font-weight: 600;
			color: #333;
			text-align: center;
		}

		.confirm-sub {
			font-size: 25rpx;
			color: #999;
			text-align: center;
			margin: 12rpx 0 32rpx;
		}

		.confirm-plate {
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 56rpx;
			margin-bottom: 40rpx;
		}

		.confirm-actions {
			display: flex;
			gap: 24rpx;

			.c-btn {
				flex: 1;
				margin: 0;
				border-radius: 40rpx;
				font-size: 30rpx;
				line-height: 80rpx;

				&::after { border: none; }
			}

			.cancel {
				background: #f2f3f5;
				color: #666;
			}

			.ok {
				background: #3b5598;
				color: #fff;
			}
		}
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
