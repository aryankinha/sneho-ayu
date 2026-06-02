import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'

const router: Router = Router()
router.use(authMiddleware)

router.get('/', (req, res) => {
  res.status(501).json({ success: false, error: 'Not Implemented for new schema' })
})

export default router
