import fs from 'fs'
import path from 'path';

const APPLICATIONS_FILE = path.join(process.cwd(), 'data', 'applications.json');

export function generateApplicationId() {
    const data = fs.readFileSync(APPLICATIONS_FILE, 'utf8')
    const applications = JSON.parse(data);

    if (applications.length === 0) {
        return 'APP001';
    }

const lastApp = applications[applications.length -1];
const lastId = lastApp.Id;

const lastNumber = parseInt(lastId.replace('APP', ''), 10);

const nextNumber = lastNumber + 1;

const paddedNumber = String(nextNumber).padStart(3, '0');

return `APP${paddedNumber}`;
}