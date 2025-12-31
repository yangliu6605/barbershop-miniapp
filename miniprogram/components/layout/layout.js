Component({
  properties: {
    title: {
      type: String,
      value: "Tnoy的美发沙龙",
    },
  },
  data: {
    statusBarHeight: 0,
  },
  attached() {
    const res = wx.getSystemInfoSync();
    this.setData({
      statusBarHeight: res.statusBarHeight,
    });
  },
});
