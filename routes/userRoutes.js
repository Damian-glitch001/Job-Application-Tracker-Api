import express from 'express';
import authMiddleware from '../middleware/auth.js';
import requireRole from '../middleware/rbac.js';

import {
  readData,
  writeData,
  USERS_FILE
} from '../helpers/fileHelpers.js';

import { createNotification } from '../helpers/createNotification.js';
import { sendEmail } from '../services/emailServices.js';

const router = express.Router();

router.get('/api/users', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const users = await readData(USERS_FILE);

        const usersWithoutPasswords = users.map(user => {
            const { password, ...userWithoutPassword } = user;
            return userWithoutPassword;
        });

        res.json(usersWithoutPasswords);
    } catch (err) {
        res.status(500).json({ message: 'Error loading users', error: err.message });
    }
});

router.get('/api/users/:Id', authMiddleware, requireRole('admin'),async (req, res) =>{
     try{
       const userId = req.params.Id;
     const users = await readData(USERS_FILE)

     const user = users.find(u => u.Id === userId);

     if (!user) {
        return res.status(404).json({ message: 'User not found'});
        
  }
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);

     } catch (err) {
        res.status(500).json({ message: 'Error loading user', error: err.message}); 
        }
});
router.patch( '/api/users/:Id/role',authMiddleware,requireRole('admin'),async (req, res) => {
     const userId = req.params.Id;
    const { role } = req.body;

    const allowedRoles = [
    'applicant',
    'recruiter',
    'admin'
];

if (!allowedRoles.includes(role)) {
    return res.status(400).json({
        message: 'Invalid role'
    });
}
const users = await readData(USERS_FILE);

const userIndex = users.findIndex(
    user => user.Id === userId
);

if (userIndex === -1) {
    return res.status(404).json({
        message: 'User not found'
    });
}
const previousRole = users[userIndex].role;

if (previousRole === role) {
    return res.status(400).json({
        message: `User is already a ${role}`
    });
}

users[userIndex].role = role;
users[userIndex].updatedAt = new Date().toISOString();
await writeData(USERS_FILE, users);

await createNotification(
    users[userIndex].Id || users[userIndex].id,
    null,
    `Your role has been changed from ${previousRole} to ${role}`
);

await sendEmail(
    users[userIndex].email,
    'Role Updated',
    `Your account role has been changed from ${previousRole} to ${role}.`
);

if  (role === 'recruiter') {
    return res.json({
        message: 'User promoted successfully',
        previousRole,
        newRole: role,
        grantedPermissions: [
            'View applications',
            'Update application status'
        ]
    })

    } if (role === 'admin') {
    return res.json({
        message: 'User promoted successfully',
        previousRole,
        newRole: role,
        grantedPermissions: [
            'Manage users',
            'Assign roles',
            'Delete applications'
        ]
    });
}
 if (role === 'applicant') {
return res.json({
    message:
        'Your account role has been changed to applicant. Recruiter and administrative privileges have been removed.',
    previousRole,
    newRole: role,
    removedPermissions: [
        'View applications',
        'Update application status',
        'Manage users',
        'Delete applications'
        ]

      });

    }
    if (previousRole === 'applicant' && role === 'recruiter') {
    return res.json({
        message: 'User promoted successfully',
        previousRole,
        newRole: role,
        grantedPermissions: [
            'View applications',
            'Update application status'
          ]
      });
   }
   if (previousRole === 'admin' && role === 'recruiter') {
    return res.json({
        message: 'User demoted successfully',
        previousRole,
        newRole: role,
        removedPermissions: [
            'Manage users',
            'Assign roles',
            'Delete applications'
           ]
       });
   }
});

router.delete('/api/users/:Id',authMiddleware, requireRole('admin'), async (req, res) => {
        const userId = req.params.Id;

        if (req.user.userId === userId) {
            return res.status(400).json({
                message: 'You cannot delete your own account'
            });
        }

        const users = await readData(USERS_FILE);

        const userIndex = users.findIndex(
            user => user.Id === userId
        );

        if (userIndex === -1) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const deletedUser = users[userIndex];

        users.splice(userIndex, 1);

        await writeData(USERS_FILE, users);

        return res.json({
            message: 'User deleted successfully',
            deletedUser: {
                Id: deletedUser.Id,
                email: deletedUser.email,
                role: deletedUser.role
            }
        });
    }
);

export default router;
