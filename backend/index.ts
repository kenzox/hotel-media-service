import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import imageRoutes from './routes/imageRoutes';
import categoryRoutes from './routes/categoryRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: '*', // Allow everyone for development
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-impersonated-hotel-id']
}));

// Request Logging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    console.log('Headers:', JSON.stringify(req.headers['authorization'] ? { ...req.headers, authorization: 'Bearer [HIDDEN]' } : req.headers));
    next();
});
app.use(express.json());

// Routes
app.use('/api/images', imageRoutes);
app.use('/api/categories', categoryRoutes);

app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// Error Handling
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

const startServer = async () => {
    try {
        const server = app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
            console.log(`Supabase URL provided: ${process.env.SUPABASE_URL ? 'Yes' : 'No'}`);
        });

        server.on('error', (err: any) => {
            if (err.code === 'EADDRINUSE') {
                console.error(`Error: Port ${PORT} is already in use.`);
                console.error('Action: Please stop the exiting process or use a different PORT.');
                process.exit(1);
            } else {
                console.error('Server failed to start:', err);
                process.exit(1);
            }
        });

    } catch (error) {
        console.error('Unexpected error during startup:', error);
        process.exit(1);
    }
};

startServer();
