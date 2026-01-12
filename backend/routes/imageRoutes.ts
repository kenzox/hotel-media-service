import express from 'express';
import * as imageController from '../controllers/imageController';
import { handleImageUpload } from '../middleware/uploadMiddleware';
import requireAuth from '../middleware/authMiddleware';

const router = express.Router();

// GET /api/images - Resimleri Listele
router.get('/', requireAuth, imageController.getImages);

// POST /api/images - Resim Yükle
router.post('/', requireAuth, handleImageUpload, imageController.uploadImage);

// POST /api/images/bulk-delete - Toplu Resim Sil
router.post('/bulk-delete', requireAuth, imageController.bulkDeleteImages);

// PATCH /api/images/bulk-update - Toplu Resim Güncelle (Kategori vs.)
router.patch('/bulk-update', requireAuth, imageController.bulkUpdateImages);

// POST /api/images/bulk-add-categories - Kategorilere Ekle (Mevcutları bozmadan)
router.post('/bulk-add-categories', requireAuth, imageController.bulkAddCategories);

// PUT /api/images/reorder - Resimleri Sırala
router.put('/reorder', requireAuth, imageController.reorderImages);

// DELETE /api/images/:id - Resim Sil
router.delete('/:id', requireAuth, imageController.deleteImage);

export default router;
