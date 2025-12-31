// 云函数入口文件
const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

// 管理员 OpenID 白名单（实际使用时应该从数据库配置表读取）
const ADMIN_OPENIDS = [
  // 'your-admin-openid-here' // 替换为实际管理员的 OpenID
];

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { action, appointmentId, status } = event;

  // 权限校验：检查是否为管理员
  // 注意：实际部署时需要配置真实的管理员 OpenID
  // 临时方案：可以先注释掉权限检查，或者在数据库创建 admins 集合存储管理员信息
  /*
  if (!ADMIN_OPENIDS.includes(openid)) {
    return { success: false, message: '无权限访问' }
  }
  */

  try {
    switch (action) {
      case "list":
        // 获取所有预约列表
        return await listAppointments(event);

      case "update":
        // 更新预约状态
        return await updateAppointmentStatus(appointmentId, status);

      default:
        return { success: false, message: "未知操作" };
    }
  } catch (err) {
    console.error("云函数 [manageAppointments] 调用失败：", err);
    return {
      success: false,
      message: "服务器错误，请稍后再试",
    };
  }
};

// 获取预约列表
async function listAppointments(params) {
  const { status, startDate, endDate, limit = 50, skip = 0 } = params;

  let query = db.collection("appointments");

  // 按状态筛选
  if (status) {
    query = query.where({ status });
  }

  // 按时间范围筛选
  if (startDate || endDate) {
    const timeFilter = {};
    if (startDate) timeFilter.gte = new Date(startDate);
    if (endDate) timeFilter.lte = new Date(endDate);
    query = query.where({
      appointmentTime: db.command.and(
        startDate
          ? db.command.gte(new Date(startDate))
          : db.command.exists(true),
        endDate ? db.command.lte(new Date(endDate)) : db.command.exists(true)
      ),
    });
  }

  const res = await query
    .orderBy("appointmentTime", "asc")
    .skip(skip)
    .limit(limit)
    .get();

  return {
    success: true,
    data: res.data,
    total: res.data.length,
  };
}

// 更新预约状态
async function updateAppointmentStatus(appointmentId, newStatus) {
  if (!appointmentId || !newStatus) {
    return { success: false, message: "参数不完整" };
  }

  if (!["pending", "confirmed", "cancelled"].includes(newStatus)) {
    return { success: false, message: "状态值无效" };
  }

  await db
    .collection("appointments")
    .doc(appointmentId)
    .update({
      data: {
        status: newStatus,
        updateTime: db.serverDate(),
      },
    });

  return {
    success: true,
    message: "状态更新成功",
  };
}
