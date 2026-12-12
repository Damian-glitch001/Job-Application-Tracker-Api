import fs from 'fs'
import path from 'path';

const NOTIFICATION_FILE = path.join(process.cwd(), 'data', 'notification.json');

export function generateNotificationId() {
    const data = fs.readFileSync(NOTIFICATION_FILE , 'utf8')
    const notifications = JSON.parse(data);

    if (notifications.length === 0) {
        return 'NOT001';
    }

const lastNOT = notifications[notifications.length -1];
const lastId = lastNOT.Id;

const lastNumber = parseInt(lastId.replace('NOT', ''), 10);

const nextNumber = lastNumber + 1;

const paddedNumber = String(nextNumber).padStart(3, '0');

return `NOT${paddedNumber}`;
}