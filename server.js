import 'dotenv/config';
import express from 'express';
import authRoutes from './routes/authRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import userRoutes from './routes/userRoutes.js';

export const app = express();
app.use(express.json());

app.use(authRoutes);
app.use(applicationRoutes);
app.use(notificationRoutes);
app.use(userRoutes);

const port = process.env.PORT || 5000;

app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Job application server is running successfully',
    });
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
