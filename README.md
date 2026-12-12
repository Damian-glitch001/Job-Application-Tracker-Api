# Job Application Tracker API

A RESTful Applicant Tracking System (ATS) built with Node.js and Express.js.

## Features

### Authentication
 User Registration
 User Login
JWT Authentication
 Password Reset

### Role-Based Access Control (RBAC)
 Applicant
 Recruiter
 Admin

### Application Management
Create Application
View Applications
 View Single Application
 Withdraw Application
 Delete Application (Admin)

### Application Workflow
 Applied
 Under Review
 Interview
 Offer
 Accepted
 Declined
 Rejected
 Withdrawn

### Notifications
 Application Submission Notifications
 Interview Notifications
 Offer Notifications
 Role Change Notifications

### Email Notifications
 Application Submitted
 Status Updates
 Interview Invitations
 Offer Notifications
 Accepted/Declined Confirmation
 Role Change Notifications

## Technologies Used

 Node.js
 Express.js
 JWT
 bcryptjs
 Nodemailer
 JSON File Storage

## Installation

```bash
git clone <repository-url>
cd Job-Application-Tracker-Api
npm install
```

Create a `.env` file:

``env
PORT=5000
JWT_SECRET=your_secret_key
EMAIL_USER=your_email
EMAIL_PASS=your_app_password
``

Start the server:

```bash
npm run dev
```

## API Endpoints

### Authentication

 POST /auth/register
  POST /auth/login
 PATCH /auth/reset-password
 GET /api/me

### Applications

 GET /api/applications
 GET /api/applications/:Id
 POST /api/applications
 PUT /api/applications/:Id
PATCH /api/applications/:Id/withdraw
 PATCH /api/applications/:Id/offer-response
 DELETE /api/applications/:Id

### User Management

GET /api/users/:Id
 PATCH /api/users/:Id/role
 DELETE /api/users/:Id

### Notifications

GET /api/notifications
 PATCH /api/notifications/:Id/read

## Future Improvements

 Resume Uploads
Cover Letter Support
 Portfolio Links
Email Verification
 Advanced Reporting
