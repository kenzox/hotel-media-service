import express from 'express';
import * as categoryController from '../controllers/categoryController';
import requireAuth from '../middleware/authMiddleware';

const router = express.Router();

router.get('/', requireAuth, categoryController.getCategories);
router.post('/', requireAuth, categoryController.createCategory);
router.patch('/:id', requireAuth, categoryController.updateCategory);
router.delete('/:id', requireAuth, categoryController.deleteCategory);

export default router;
