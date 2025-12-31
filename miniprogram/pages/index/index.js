// 获取应用实例
const app = getApp();

Page({
  data: {
    announcement: "", // 公告内容
    services: [], // 服务列表，从数据库获取
    serviceIndex: 0, // 选择的服务索引
    customerName: "",
    phoneNumber: "",
    date: "", // 选择的日期
    time: "", // 选择的时间
    loading: false, // 提交按钮加载状态
  },

  onLoad() {
    // 页面加载时，获取公告和服务列表
    this.getAnnouncement();
    this.getServices();
  },

  // 获取最新公告
  async getAnnouncement() {
    const db = wx.cloud.database();
    try {
      const res = await db
        .collection("announcements")
        .orderBy("updateTime", "desc")
        .limit(1)
        .get();
      if (res.data.length > 0) {
        this.setData({ announcement: res.data[0].content });
      }
    } catch (err) {
      console.error("获取公告失败:", err);
    }
  },

  // 获取服务项目列表
  async getServices() {
    const db = wx.cloud.database();
    try {
      const res = await db.collection("services").get();
      this.setData({ services: res.data });
    } catch (err) {
      console.error("获取服务列表失败:", err);
    }
  },

  // 表单输入处理函数
  onNameInput(e) {
    this.setData({ customerName: e.detail.value });
  },
  onPhoneInput(e) {
    this.setData({ phoneNumber: e.detail.value });
  },
  onServiceChange(e) {
    this.setData({ serviceIndex: e.detail.value });
  },
  onDateChange(e) {
    this.setData({ date: e.detail.value });
  },
  onTimeChange(e) {
    this.setData({ time: e.detail.value });
  },

  // 提交预约
  async onSubmit() {
    // 1. 表单验证
    if (!this.data.customerName.trim()) {
      wx.showToast({ title: "请输入姓名", icon: "none" });
      return;
    }
    if (
      !this.data.phoneNumber.trim() ||
      !/^1[3-9]\d{9}$/.test(this.data.phoneNumber)
    ) {
      wx.showToast({ title: "请输入正确手机号", icon: "none" });
      return;
    }
    if (this.data.services.length === 0) {
      wx.showToast({ title: "请选择服务项目", icon: "none" });
      return;
    }
    if (!this.data.date || !this.data.time) {
      wx.showToast({ title: "请选择预约时间", icon: "none" });
      return;
    }

    // 2. 准备数据
    const selectedService = this.data.services[this.data.serviceIndex];
    const appointmentTime = `${this.data.date}T${this.data.time}:00+08:00`;

    // 3. 显示加载状态
    this.setData({ loading: true });

    // 4. 调用云函数
    try {
      const res = await wx.cloud.callFunction({
        name: "makeAppointment",
        data: {
          customerName: this.data.customerName,
          phoneNumber: this.data.phoneNumber,
          serviceId: selectedService._id,
          appointmentTime: appointmentTime,
        },
      });

      // 5. 处理结果
      if (res.result.success) {
        wx.showToast({ title: "预约成功！", icon: "success" });
        // 清空表单
        this.setData({
          customerName: "",
          phoneNumber: "",
          date: "",
          time: "",
          serviceIndex: 0,
        });
        // 延迟跳转到我的页面
        setTimeout(() => {
          wx.navigateTo({ url: "/pages/mine/mine" });
        }, 1500);
      } else {
        wx.showToast({ title: res.result.message || "提交失败", icon: "none" });
      }
    } catch (err) {
      console.error("提交预约失败:", err);
      wx.showToast({ title: "网络错误，请重试", icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  },

  //跳转到我的页面
  goMine() {
    wx.navigateTo({ url: "/pages/mine/mine" });
  },
});
