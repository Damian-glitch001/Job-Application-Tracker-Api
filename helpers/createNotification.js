import fs from 'fs/promises';
import path from 'path';
import { generateNotificationId } from './notification-id.js';


const NOTIFICATION_FILE = path.join(process.cwd(),'data','notification.json');

export async function createNotification(
    userId,
    applicationId,
    message
)
 {
    const data = await fs.readFile(NOTIFICATION_FILE,'utf8');


const notifications = JSON.parse(data);

const notificationId = generateNotificationId();

const notification = {
    Id: notificationId,
    userId,
    applicationId,
    message,
    read: false,
    createdAt: new Date().toISOString()
};
notifications.push(notification);
await fs.writeFile(NOTIFICATION_FILE, JSON.stringify(notifications, null, 2), 'utf8');
return notification;
};
