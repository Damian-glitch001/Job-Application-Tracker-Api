import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import {
  readData,
  writeData,
  USERS_FILE
} from '../helpers/fileHelpers.js';

import { generateUserId } from '../helpers/user-id.js';
import { createNotification } from '../helpers/createNotification.js';
import { sendEmail } from '../services/emailServices.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

router.post('/auth/register', async (req, res) => {
    try {
        const{email,password} = req.body;
        if (!email || !password) {
            return res.status(400).json({message: 'email and password  are required'})
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailRegex.test(email)) {
    return res.status(400).json({
        message: 'Please enter a valid email address'
    });
}
  const passwordRegex =
/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
if (!passwordRegex.test(password)) {
    return res.status(400).json({
        message:
        'Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number and one special character'
    });
}
        const users = await readData(USERS_FILE);
        const existingUser = users.find(user => user.email ===email)

        if (existingUser) {
            return res.status(400).json ({ message: 'Email has already been registered under this account'})
        }

        const hashedPassword = await bcrypt.hash(password,10)

        const newUser = {
        Id: generateUserId(),
        email: email,
        password: hashedPassword,
        role: 'applicant',
        createdAt : new Date().toISOString(),
        updatedAt : new Date().toISOString()
        }

        users.push(newUser)
        await writeData(USERS_FILE,users)

        const { password : _, ...userWithoutPassword } = newUser
        res.status(201).json({
            message: 'Registration successful',
            user: userWithoutPassword
        })

    }catch (error) {
        console.log('Registration error:', error);
            res.status(500).json({message : 'Something went wrong from our End'});
    }
});
router.post('/auth/login', async (req,res) => {
    const { email, password} = req.body;

    if(!email || !password) {
        return res.status(400).json({message: 'Email and password are required'});
    }

    const users = await readData(USERS_FILE);
    const user = users.find(u =>u.email ===email);

    if(!user) {
        return res.status(401).json({ message: 'invalid email or password'})
    }

    const isPasswordCorrect = await bcrypt.compare(password,user.password);

    if (!isPasswordCorrect) {
        return res.status(401).json({ message: 'Invalid email or password'});
    }

    const token = jwt.sign(
        {
            userId: user.Id,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h'}
    );

    res.status(200).json({
        message: 'login successful',
        token,
        user: {
            Id: user.Id,
            email: user.email,
            role: user.role
        }
    });
})
router.patch('/auth/reset-password', async (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !newPassword) {
    return res.status(400).json({
        message: 'Email and new password are required'
    });
  }
    const users = await readData(USERS_FILE);

const userIndex = users.findIndex(
    user => user.email === email
);

if (userIndex === -1) {
    return res.status(404).json({
        message: 'User not found'
    });
}
   const hashedPassword =
    await bcrypt.hash(newPassword, 10);
    users[userIndex].password = hashedPassword;
    users[userIndex].updatedAt = new Date().toISOString();
    await writeData(USERS_FILE, users);

    res.json({
    message: 'Password reset successfully'
  });
});
router.get('/api/me', authMiddleware, (req, res) => {
    res.json({
        message: 'Access Granted',
        userId: req.user.userId,
        role: req.user.role
      });
   });

export default router;
