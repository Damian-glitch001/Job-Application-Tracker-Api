import express from 'express';

import authMiddleware from '../middleware/auth.js';
import requireRole from '../middleware/rbac.js';

import {
  readData,
  writeData,
  APPS_FILE,
  USERS_FILE
} from '../helpers/fileHelpers.js';

import { generateApplicationId } from '../helpers/application-id.js';
import { createNotification } from '../helpers/createNotification.js';
import { sendEmail } from '../services/emailServices.js';

const router = express.Router();

router.get('/api/applications', authMiddleware, async (req, res) => {
    console.log (req.query)
  
  try {
        const applications = await readData(APPS_FILE);

        const {status, company, position} = req.query;

        let filteredApplications = applications;

        if (status) {
            filteredApplications = filteredApplications.filter(app => app.status === status);
        }

        if (company) {
            filteredApplications = filteredApplications.filter(app => app.company.toLowerCase().includes(company.toLowerCase()));
        }

        if (position) {
            filteredApplications = filteredApplications.filter(app => app.position.toLowerCase().includes(position.toLowerCase()));
        }

        if (req.user.role === 'recruiter') {
            return res.json(filteredApplications);
        }
        
        if (req.user.role === 'applicant') {
           return res.json(filteredApplications.filter(app => app.ownerId === req.user.userId));
        }

        res.json(filteredApplications); 

    } catch (err){
        res.status(500).json({ message: 'Error loading applications', error: err.message});
    }
});

router.post('/api/applications', authMiddleware, requireRole('applicant'), async (req, res) => {

  const { company, position } = req.body;


  if (!company || !position) {
    return res.status(400).json({ message: 'Company and position are required' });
  }

  const trimmedCompany = company.trim();
  const trimmedPosition = position.trim();

  const companyRegex = /^[A-Za-z0-9\s&.-]+$/;

  if (!companyRegex.test(trimmedCompany)) {
    return res.status(400).json({
      message: 'Please enter a valid company name'
    });
  }

  if (trimmedCompany.length < 4) {
    return res.status(400).json({
      message: 'Company name is too short'
    });
  }

  const positionRegex = /^[A-Za-z0-9\s/&()-]+$/;

  if (!positionRegex.test(trimmedPosition)) {
    return res.status(400).json({
      message: 'Please enter a valid position name'
    });
  }

  if (trimmedPosition.length < 4) {
    return res.status(400).json({
      message: 'Position name is too short'
    });
  }

  try {
    const applications = await readData(APPS_FILE);

    const existingApplication = applications.find(
      app =>
        app.ownerId === req.user.userId &&
        app.company.toLowerCase() === trimmedCompany.toLowerCase() &&
        app.position.toLowerCase() === trimmedPosition.toLowerCase()
    );

    if (existingApplication) {
      return res.status(400).json({ message: 'Application already submitted for this position' });
    }

    console.log(req.user);
    const newApplication = {
      Id: generateApplicationId(applications),
      company: trimmedCompany,
      position: trimmedPosition,
      status: 'applied',
      ownerId: req.user.userId,
      recruiterNote: '',
      dateApplied: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    applications.push(newApplication);
    await writeData(APPS_FILE, applications);

    await createNotification(
      req.user.userId,
      newApplication.Id,
      'Application submitted successfully'
    );

    const users = await readData(USERS_FILE);
    const currentUser = users.find(user => user.Id === req.user.userId);

    await sendEmail(
      currentUser.email,
      'Application Submitted',
      'Your application has been submitted successfully.'
    );

    res.status(201).json({
      message: 'Application submitted successfully',
      application: newApplication
    });

  } catch (err) {
    res.status(500).json({ message: 'Error saving application', error: err.message });
  }
});

router.get('/api/applications/:Id', authMiddleware, async (req, res) =>{
  try{
        const appId = req.params.Id;

        const applications = await readData(APPS_FILE)
        const application = applications.find(app => app.Id === appId)

        if(!application) {
            return res.status(404).json({ message: 'Application not found'});
        }
        const isOwner = application.ownerId === req.user.userId;
        const isStaff =
         req.user.role === 'admin' ||
         req.user.role === 'recruiter'

        if (!isOwner && !isStaff) {
            return res.status(403).json ({ message: 'Access denied'});
        }

        res.json(application);
    } catch (err) {
        res.status(500).json({ message: 'Error loading application', error: err.message});
    }
});
//application status and recruiter notes//
router.put('/api/applications/:Id', authMiddleware, requireRole('recruiter', 'admin'), async (req, res) => {
  try {
    const appId = req.params.Id;
    const { status, recruiterNote } = req.body;

    if (status === undefined && recruiterNote === undefined) {
      return res.status(400).json({ message: 'Provide a status and/or recruiterNote to update' });
    }

    const applications = await readData(APPS_FILE);
    const index = applications.findIndex(app => app.Id === appId);

    if (index === -1) {
      return res.status(404).json({ message: 'Application not found'});
    }

    const currentStatus = applications[index].status;

    const lockedStatuses = ['withdrawn', 'rejected', 'accepted', 'declined'];
    if (lockedStatuses.includes(currentStatus)) {
      return res.status(400).json({
        message: `cannot update, application is already ${currentStatus}`
      });
    }

    if (status !== undefined) {
      // 'accepted'/'declined' are chosen by the applicant (offer-response route)
      // 'withdrawn' is set by the applicant (withdraw route)
      const validTransitions = {
        'applied': ['under review'],
        'under review': ['interview', 'rejected'],
        'interview': ['offer', 'rejected']
      };

      const allowed = validTransitions[currentStatus] || [];
      if (!allowed.includes(status)) {
        return res.status(400).json({
          message: `Cannot change from "${currentStatus}" to "${status}"`,
          allowedNextStatuses: allowed
        });
      }
      applications[index].status = status;
    }

    if (recruiterNote !== undefined) {
      applications[index].recruiterNote = recruiterNote;
    }

    applications[index].updatedAt = new Date().toISOString();
    await writeData(APPS_FILE, applications);

    const users = await readData(USERS_FILE);

   const applicant = users.find(
    user => user.Id === applications[index].ownerId
   );

   let notificationMessage =
    `Your application status has been updated to ${applications[index].status}`;

    if (status === 'interview') {
    notificationMessage =
        'Congratulations! You have been selected for an interview for this position.';
}

if (status === 'offer') {
    notificationMessage =
        'Congratulations! You have received an offer for this position.';
}

   await createNotification(
    applications[index].ownerId,
    applications[index].Id,
    notificationMessage
   );

   if (applicant) {
    await sendEmail(
        applicant.email,
        'Application Status Update',
        `Your application status has been updated to ${applications[index].status}.`
    );
}

    res.json({
      message: 'Application updated successfully',
      application: applications[index]
    });
  } catch (err) {
    res.status(500).json({ message: 'Error updating applications', error: err.message });
   }
  });

// Applicant responds to an offer: accepted or declined
router.patch('/api/applications/:Id/offer-response', authMiddleware, requireRole('applicant'), async (req, res) => {
  try {
    const { response } = req.body;

    if (!['accepted', 'declined'].includes(response)) {
      return res.status(400).json({ message: 'response must be "accepted" or "declined"' });
    }

    const applications = await readData(APPS_FILE);
    const index = applications.findIndex(app => app.Id === req.params.Id);

    if (index === -1) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (applications[index].ownerId !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized to respond to this application' });
    }

    if (applications[index].status !== 'offer') {
      return res.status(400).json({ message: 'You can only respond to an application with status "offer"' });
    }

    applications[index].status = response;
    applications[index].updatedAt = new Date().toISOString();
    await writeData(APPS_FILE, applications);

    await createNotification(
    applications[index].ownerId,
    applications[index].Id,
    `You have ${response} the offer`
);

const users = await readData(USERS_FILE);

const applicant = users.find(
    user => user.Id === applications[index].ownerId
);

if (applicant) {
    await sendEmail(
        applicant.email,
        'Offer Response Confirmation',
        `You have ${response} the offer.`
    );
}


    res.json({ message: `Offer ${response}`, application: applications[index] });
  } catch (err) {
    res.status(500).json({ message: 'Error responding to offer', error: err.message });
  }
});

router.patch('/api/applications/:Id/withdraw', authMiddleware, async (req, res) => {
  try {
    const appId = req.params.Id;
    const applications = await readData(APPS_FILE);
    const index = applications.findIndex(app => app.Id === appId);

    if (index === -1) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const app = applications[index];

    if (app.ownerId !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized to withdraw this application' });
    }

    if (app.status === 'withdrawn') {
      return res.status(400).json({ message: 'Application has already been withdrawn' });
    }

    if (app.status !== 'applied') {
      return res.status(400).json({ 
        message: 'Cannot withdraw this application, because it is under review, in interview, or has an offer. Please contact the recruiter for further assistance.' 
      });
    }

    applications[index].status = 'withdrawn';
    applications[index].withdrawnAt = new Date().toISOString();
    applications[index].updatedAt = new Date().toISOString();

    await writeData(APPS_FILE, applications);
    res.json({
      message: 'Application withdrawn successfully',
      application: applications[index]
    });
  } catch (err) {
    res.status(500).json({ message: 'Error withdrawing application', error: err.message });
  }
});

//  DELETE application.... ADMIN ONLY (permanent removal)
router.delete('/api/applications/:Id', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const appId = req.params.Id;
    const applications = await readData(APPS_FILE);
    const filtered = applications.filter(app => app.Id !== appId);

    if (applications.length === filtered.length) {
      return res.status(404).json({ message: 'Application not found' });
    }

    await writeData(APPS_FILE, filtered);
    res.json({ message: 'Application deleted permanently' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting application', error: err.message });
  }
});

export default router;
