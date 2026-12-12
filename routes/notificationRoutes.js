import express from 'express';

import authMiddleware from '../middleware/auth.js';

import {
  readData,
  writeData,
  NOTIFICATION_FILE
} from '../helpers/fileHelpers.js';

const router = express.Router();

router.get('/api/notifications', authMiddleware, async (req, res) => {
    try {
        const notifications = await readData(NOTIFICATION_FILE);

        console.log('USER:', req.user);
        console.log('NOTIFICATIONS:', notifications);

        const userNotifications = notifications.filter(
            notification => notification.userId === req.user.userId
        );

        console.log('FILTERED:', userNotifications);

        res.json(userNotifications);

    } catch (err) {
        res.status(500).json({
            message: 'Error loading notifications',
            error: err.message
        });
    }
});
router.patch('/api/notifications/:Id/read', authMiddleware, async (req, res) => {
  try {
    const notificationId = req.params.Id;

    const notifications = await readData(NOTIFICATION_FILE);

    const index = notifications.findIndex(
      notification => notification.Id === notificationId
    );

    if (index === -1) {
      return res.status(404).json({
        message: 'Notification not found'
      });
    }

    if (notifications[index].userId !== req.user.userId) {
      return res.status(403).json({
        message: 'Access denied'
      });
    }

    notifications[index].read = true;

    await writeData(NOTIFICATION_FILE, notifications);

    res.json({
      message: 'Notification marked as read',
      notification: notifications[index]
    });

  } catch (err) {
    res.status(500).json({
      message: 'Error updating notification',
      error: err.message
    });
  }
});

export default router;
