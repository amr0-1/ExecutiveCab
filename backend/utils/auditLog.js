const AuditLog = require('../models/AuditLog');

const ACTION_TYPES = {
  LOGIN: 'login',
  LOGOUT: 'logout',
  CONFIG: 'config',
  SUSPEND: 'suspend',
  APPROVE: 'approve',
  REJECT: 'reject',
  OVERRIDE: 'override',
  EXPORT: 'export',
  CANCEL: 'cancel',
  BROADCAST: 'broadcast',
};

const ENTITY_TYPES = {
  USER: 'User',
  DRIVER: 'Driver',
  RIDE: 'Ride',
  SURGE: 'SurgeZone',
  COMPLAINT: 'Complaint',
  NOTIFICATION: 'Notification',
  TRANSACTION: 'Transaction',
};

async function logAdminAction(req, actionType, description, entityType = null, entityId = null, details = null) {
  try {
    const adminId = req.user?._id;

    if (!adminId) {
      console.warn('[AuditLog] Cannot log action: no admin user on request');
      return null;
    }

    const logEntry = await AuditLog.create({
      action: actionType,
      adminId,
      entityType,
      entityId,
      details: {
        description,
        ...(details || {}),
      },
    });

    return logEntry;
  } catch (error) {
    console.error('[AuditLog] Failed to create audit log entry:', error.message);
    return null;
  }
}

function createAuditMiddleware(actionType, description, entityType = null) {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = function(data) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const entityId = req.params?.id || data?.entityId || data?.id;
        logAdminAction(req, actionType, description, entityType, entityId, {
          statusCode: res.statusCode,
          params: req.params,
          query: req.query,
        }).catch(() => {});
      }
      return originalJson(data);
    };

    next();
  };
}

module.exports = {
  logAdminAction,
  createAuditMiddleware,
  ACTION_TYPES,
  ENTITY_TYPES,
};
