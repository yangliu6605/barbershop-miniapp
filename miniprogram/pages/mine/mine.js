// 获取应用实例
const app = getApp();

Page({
  data: {
    appointments: [],
    loading: true,
    statusMap: {
      pending: "待确认",
      confirmed: "已确认",
      cancelled: "已取消",
    },
  },

  onLoad() {
    this.loadAppointments();
  },

  onShow() {
    // 每次显示页面时刷新列表
    this.loadAppointments();
  },

  // 加载预约列表
  async loadAppointments() {
    this.setData({ loading: true });
    const db = wx.cloud.database();

    try {
      const res = await db
        .collection("appointments")
        .where({
          _openid: db.command.exists(true), // 自动筛选当前用户的记录
        })
        .orderBy("appointmentTime", "desc")
        .get();

      // 格式化时间显示
      const appointments = res.data.map((item) => {
        return {
          ...item,
          appointmentTimeStr: this.formatDateTime(item.appointmentTime),
          createTimeStr: this.formatDateTime(item.createTime),
        };
      });

      this.setData({
        appointments: appointments,
        loading: false,
      });
    } catch (err) {
      console.error("获取预约列表失败:", err);
      wx.showToast({ title: "加载失败，请重试", icon: "none" });
      this.setData({ loading: false });
    }
  },

  // 格式化日期时间
  formatDateTime(date) {
    if (!date) return "";
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hour = String(d.getHours()).padStart(2, "0");
    const minute = String(d.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day} ${hour}:${minute}`;
  },

  // 取消预约
  async cancelAppointment(e) {
    const id = e.currentTarget.dataset.id;

    const res = await wx.showModal({
      title: "确认取消",
      content: "确定要取消这个预约吗？",
    });

    if (!res.confirm) return;

    wx.showLoading({ title: "处理中..." });

    try {
      const db = wx.cloud.database();
      await db
        .collection("appointments")
        .doc(id)
        .update({
          data: {
            status: "cancelled",
            updateTime: db.serverDate(),
          },
        });

      wx.hideLoading();
      wx.showToast({ title: "已取消预约" });
      this.loadAppointments(); // 刷新列表
    } catch (err) {
      console.error("取消预约失败:", err);
      wx.hideLoading();
      wx.showToast({ title: "操作失败，请重试", icon: "none" });
    }
  },

  // 跳转到预约页面
  goToIndex() {
    wx.navigateTo({ url: "/pages/index/index" });
  },
});
