import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';

// Storage configuration (Memory/Memory for Sharp operations)
const storage = multer.memoryStorage();

// File Filter
const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, WEBP and GIF types are allowed.'));
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
    },
});

export const handleImageUpload = (req: Request, res: any, next: any) => {
    const uploadSingle = upload.single('image');

    uploadSingle(req, res, (err: any) => {
        if (err) {
            console.error('Multer Upload Error:', err);
        }
        if (err instanceof multer.MulterError) {
            // A Multer error occurred when uploading.
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(413).json({ error: 'File too large', details: 'Maximum file size is 10MB' });
            }
            return res.status(400).json({ error: 'File upload error', details: err.message });
        } else if (err) {
            // An unknown error occurred when uploading.
            return res.status(400).json({ error: 'Invalid file', details: err.message });
        }

        // Everything went fine.
        next();
    });
};

export default upload;
