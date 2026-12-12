import fs from 'fs'
import path from 'path'

const USERS_FILE = path.join(process.cwd(), 'data', 'users.json');

export function generateUserId() {
    const data = fs.readFileSync(USERS_FILE, 'utf8')
    const users = JSON.parse(data);

    if(users.length === 0) {
        return 'USR001';
    }

    const lastUser =users[users.length -1]
    const lastId = lastUser.Id;

    const lastNumber = parseInt(lastId.replace('USR', ''), 10);

    const nextNumber = lastNumber + 1;
    const paddedNumber = String(nextNumber).padStart(3, '0');
    return `USR${paddedNumber}`; 
}