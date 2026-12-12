import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

export const USERS_FILE = path.join(DATA_DIR, 'users.json');
export const APPS_FILE = path.join(DATA_DIR, 'applications.json');
export const NOTIFICATION_FILE = path.join(DATA_DIR, 'notification.json');

export async function readData(filepath) {
    try {
        const data = await fs.readFile(filepath, 'utf8');
        return JSON.parse(data) || [];
    } catch (error) {
        return [];
    }
}

export async function writeData(filePath, data) {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}
