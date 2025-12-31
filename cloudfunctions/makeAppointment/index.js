// 云函数入口文件
const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }); // 使用当前云环境

// 获取数据库引用
const db = cloud.database();

// 云函数入口函数
exports.main = async (event, context) => {
  const { customerName, phoneNumber, serviceId, appointmentTime } = event;
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  // 1. 基础校验
  if (!customerName || !phoneNumber || !serviceId || !appointmentTime) {
    return { success: false, message: "请填写完整的预约信息" };
  }

  // 2. 手机号格式校验
  if (!/^1[3-9]\d{9}$/.test(phoneNumber)) {
    return { success: false, message: "手机号格式不正确" };
  }

  // 3. 时间校验
  const appointmentDate = new Date(appointmentTime);
  if (isNaN(appointmentDate.getTime())) {
    return { success: false, message: "预约时间格式不正确" };
  }
  if (appointmentDate < new Date()) {
    return { success: false, message: "预约时间不能早于当前时间" };
  }

  try {
    // 4. 验证服务是否存在
    const serviceCheck = await db.collection("services").doc(serviceId).get();
    if (!serviceCheck.data) {
      return { success: false, message: "所选服务不存在" };
    }

    // 5. 插入预约记录
    const result = await db.collection("appointments").add({
      data: {
        openid: openid,
        customerName: customerName,
        phoneNumber: phoneNumber,
        serviceId: serviceId,
        serviceName: serviceCheck.data.name,
        appointmentTime: appointmentDate,
        status: "pending",
        createTime: db.serverDate(),
        updateTime: db.serverDate(),
      },
    });

    return {
      success: true,
      message: "预约提交成功，等待店家确认",
      appointmentId: result._id,
    };
  } catch (err) {
    console.error("云函数 [makeAppointment] 调用失败：", err);
    return {
      success: false,
      message: "服务器忙，请稍后再试",
    };
  }
};
