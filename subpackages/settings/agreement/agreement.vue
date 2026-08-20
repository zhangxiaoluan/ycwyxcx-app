<template>
  <view class="agreement-page">
    <view class="policy-card" v-if="policy">
      <view class="policy-header">
        <text class="policy-title">{{ policy.title }}</text>
        <text class="policy-meta">更新日期：{{ policy.updatedAt }}</text>
        <text class="policy-intro">{{ policy.introduction }}</text>
      </view>

      <view class="policy-section" v-for="(section, index) in policy.sections" :key="index">
        <view class="section-head">
          <text class="section-number">{{ index + 1 }}</text>
          <text class="section-title">{{ section.title }}</text>
        </view>
        <text class="section-content" v-if="section.content">{{ section.content }}</text>
        <view class="section-items" v-if="section.items && section.items.length > 0">
          <view class="section-item" v-for="(item, itemIndex) in section.items" :key="itemIndex">
            <view class="item-dot"></view>
            <text class="item-text">{{ item }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
const policies = {
  user: {
    title: '智慧物业用户服务协议',
    updatedAt: '2026-08-20',
    introduction: '本协议用于说明您使用智慧物业小程序服务的账号规则、服务内容、用户义务、责任边界及协议变更方式。请您在使用手机号快捷登录前仔细阅读并充分理解本协议。',
    sections: [
      {
        title: '协议的接受',
        content: '您勾选同意本协议并通过手机号快捷登录，或实际使用本小程序服务，即表示您已阅读并同意接受本协议及《智慧物业隐私政策》。若您不同意本协议或隐私政策，请停止注册或使用相关服务。'
      },
      {
        title: '账号与服务',
        items: [
          '您授权微信提供手机号后，我们将使用该手机号和微信登录标识为您创建或匹配账号，用于登录、身份识别、消息通知和账号安全校验。',
          '本小程序提供公告阅读、社区互动、报修、任务、便民服务、积分签到与积分兑换等功能。具体功能以页面实际提供为准。',
          '部分功能需要您补充服务必要信息，例如房屋绑定信息、家庭成员信息、报修描述、任务描述或联系方式；未提供时，相关功能可能无法完成。'
        ]
      },
      {
        title: '用户行为规范',
        items: [
          '您应提供真实、准确、合法的信息，并及时更新联系方式等相关资料。',
          '不得发布违法、侵权、虚假、骚扰、欺诈、泄露他人隐私或破坏社区秩序的内容。',
          '不得干扰平台正常运营，不得利用平台从事商业欺诈、恶意注册、刷积分或其他异常行为。',
          '您发布的内容应确保拥有相应权利；因您提供或发布的信息引起的责任，由您自行承担。'
        ]
      },
      {
        title: '服务信息与内容管理',
        content: '为维护社区秩序和服务可用性，我们可能对违规内容采取删除、屏蔽、限制发布等措施，并依法保存必要记录。您可在相关页面查看、修改或删除自己提交的内容；因法律法规或审计要求必须留存的资料除外。'
      },
      {
        title: '用户个人信息保护',
        content: '我们收集、使用、存储和保护个人信息的方式，请参见《智慧物业隐私政策》。涉及手机号、位置、相册、相机等敏感信息或权限时，我们会在具体功能中使用前另行说明目的，并通过微信授权弹窗等方式取得您的同意。'
      },
      {
        title: '服务变更、中断与终止',
        content: '我们可能根据运营情况新增、调整、暂停或终止部分服务。因系统维护、网络故障、不可抗力或其他非故意原因造成服务暂时无法使用，我们将尽可能及时恢复，但不承担由此造成的间接损失。'
      },
      {
        title: '免责与责任限制',
        content: '本小程序提供的信息和服务仅供日常生活参考，不构成专业承诺。您通过任务、社区、便民服务等功能与其他用户或第三方发生的沟通、交易或纠纷，应由相关方自行处理；依法应由平台承担的责任除外。'
      },
      {
        title: '协议更新',
        content: '本协议可能随服务变化更新。更新后我们会通过页面提示等适当方式告知您。若您继续使用服务，视为接受更新后的协议；不同意时，您可停止使用并申请删除账号。'
      },
      {
        title: '联系与争议处理',
        content: '如您对本协议有疑问，可通过小程序内意见反馈或客服渠道联系我们。因本协议引起的争议，双方应先协商解决；协商不成的，依法向有管辖权的人民法院提起诉讼。'
      }
    ]
  },
  privacy: {
    title: '智慧物业隐私政策',
    updatedAt: '2026-08-20',
    introduction: '本政策说明我们如何收集、使用、存储、共享和保护您的个人信息，以及您可以行使的权利。我们不会超出本政策所述目的收集个人信息，也不会在您未授权时获取您的手机号、位置、相机或相册信息。',
    sections: [
      {
        title: '我们收集的信息',
        items: [
          '账号登录信息：在您主动勾选同意并点击手机号快捷登录后，通过微信手机号快速验证能力取得手机号；同时取得微信登录标识，用于创建账号和保障登录安全。',
          '资料信息：您主动提交或修改的昵称、头像、姓名、联系方式等资料。相关资料由您自主填写，可不提供不影响基础浏览功能。',
          '服务必要信息：您使用房屋绑定、家庭成员、报修、任务、社区动态、意见反馈或积分兑换等功能时主动提交的房屋信息、成员关系、服务描述、图文内容、联系信息、收货或联系信息。',
          '设备与权限信息：仅在使用拍照上传、选择图片、位置打卡或附近服务等功能时，通过微信授权取得相机、相册或位置权限对应的信息。',
          '日志信息：访问时间、页面路径、操作结果、网络状态和设备基础信息，用于安全风控、故障排查和服务运行统计。'
        ]
      },
      {
        title: '收集方式与使用目的',
        items: [
          '手机号：用于注册登录、账号匹配、身份验证、服务通知和必要联系；仅在您授权后取得。',
          '微信登录标识：用于识别账号、维持登录状态、防止恶意注册和保障账号安全。',
          '房屋与家庭成员信息：用于核验您与房屋或家庭成员的服务关系，提供报修、社区及家庭成员管理功能。',
          '报修、任务和反馈信息：用于发布、处理、跟进、评价和回复您的服务请求。',
          '社区内容：用于展示您发布或参与的动态、图片和评论，并按您的设置展示必要信息。',
          '图片和视频：用于报修证明、动态展示、任务完成证明或问题反馈。',
          '位置信息：仅用于安保打卡、附近服务或基于位置的功能；您拒绝授权后，相关功能不可用，但不影响其他功能。',
          '积分与兑换记录：用于计算积分、展示记录、完成兑换和处理售后。'
        ]
      },
      {
        title: '授权与拒绝',
        content: '手机号快捷登录、位置、相机、相册等授权均由您主动触发。您可以拒绝授权；拒绝后我们不会取得对应信息，但依赖该信息的功能无法使用。您可在微信设置或小程序授权管理中关闭相应权限。'
      },
      {
        title: '存储与保护',
        items: [
          '个人信息存储在受访问控制保护的服务器中，仅授权必要运维和客服人员在履行职责所必需时访问。',
          '保存期限为实现处理目的所必需的最短时间以及法律法规要求的保存期限；超出期限后将删除或匿名化处理。',
          '我们采取传输加密、访问控制、日志审计和安全监控等措施降低泄露、篡改或丢失风险。',
          '若发生个人信息安全事件，我们将及时启动应急处置，并按法律法规要求告知您和处理措施。'
        ]
      },
      {
        title: '共享、转让与公开',
        content: '未经您的单独同意，我们不会向第三方出售、转让或公开您的个人信息。为提供服务所必需时，我们仅会在达到本政策目的的最小范围内委托可信服务提供者处理数据，并要求其保密和安全处理。法律法规另有规定或司法机关依法要求的除外。'
      },
      {
        title: '您的权利',
        items: [
          '您可在个人资料、房屋绑定、家庭成员、社区内容等页面查看、更正或删除自己提交的信息。',
          '您可在微信小程序设置中管理位置、相机、相册等权限，也可撤回已同意的授权。',
          '您可通过意见反馈或客服申请查询、删除账号或注销账号；我们将在核验身份后依法处理。',
          '法律法规要求留存的交易、安全和审计记录，在必要期限内将继续保存。'
        ]
      },
      {
        title: '未成年人保护',
        content: '本小程序面向物业服务相关用户。若您是未满十八周岁的未成年人，请在监护人阅读并同意本政策后使用。我们不会主动收集未成年人个人信息；如发现未取得监护人有效同意而收集的，将尽快删除。'
      },
      {
        title: '政策更新与联系方式',
        content: '本政策更新后会在小程序内提示。如您对个人信息处理有投诉、建议或行使权利请求，可通过小程序内意见反馈或客服渠道联系我们，我们将在十五个工作日内处理并回复。'
      }
    ]
  }
}

export default {
  data() {
    return {
      type: 'user',
      policy: null
    }
  },
  onLoad(options) {
    this.type = options && options.type === 'privacy' ? 'privacy' : 'user'
    this.policy = policies[this.type]
    uni.setNavigationBarTitle({
      title: this.type === 'privacy' ? '隐私政策' : '用户服务协议'
    })
  }
}
</script>

<style lang="scss">
.agreement-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 24rpx 24rpx 60rpx;
  box-sizing: border-box;

  .policy-card {
    background: #ffffff;
    border-radius: 12rpx;
    padding: 32rpx 28rpx;
  }

  .policy-header {
    padding-bottom: 26rpx;
    border-bottom: 1rpx solid #edf0f5;

    .policy-title {
      display: block;
      font-size: 36rpx;
      line-height: 1.4;
      color: #263243;
      font-weight: 700;
    }

    .policy-meta {
      display: block;
      margin-top: 12rpx;
      font-size: 22rpx;
      color: #8a94a6;
    }

    .policy-intro {
      display: block;
      margin-top: 20rpx;
      font-size: 25rpx;
      line-height: 1.7;
      color: #4f5866;
    }
  }

  .policy-section {
    padding-top: 28rpx;

    .section-head {
      display: flex;
      align-items: center;

      .section-number {
        width: 36rpx;
        height: 36rpx;
        border-radius: 10rpx;
        background: #edf2fa;
        color: #3b5598;
        font-size: 20rpx;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .section-title {
        margin-left: 14rpx;
        font-size: 29rpx;
        line-height: 1.4;
        color: #263243;
        font-weight: 700;
      }
    }

    .section-content {
      display: block;
      margin-top: 14rpx;
      font-size: 24rpx;
      line-height: 1.75;
      color: #4f5866;
    }

    .section-items {
      margin-top: 10rpx;

      .section-item {
        display: flex;
        align-items: flex-start;
        margin-top: 12rpx;

        .item-dot {
          width: 8rpx;
          height: 8rpx;
          border-radius: 50%;
          background: #8a94a6;
          margin: 17rpx 14rpx 0 4rpx;
          flex-shrink: 0;
        }

        .item-text {
          flex: 1;
          font-size: 24rpx;
          line-height: 1.7;
          color: #4f5866;
        }
      }
    }
  }
}
</style>