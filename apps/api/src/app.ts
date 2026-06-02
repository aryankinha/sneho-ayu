import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'

import authRouter from './routes/auth.js'
import babyRouter from './routes/baby.js'
import motherRouter from './routes/mother.js'
import dashboardRouter from './routes/dashboard.js'
import feedingRouter from './routes/feeding.js'
import vitalsRouter from './routes/vitals.js'
import growthRouter from './routes/growth.js'
import checklistRouter from './routes/checklist.js'
import onboardingRouter from './routes/onboarding.js'
import { errorHandler } from './middleware/errorHandler.js'

const app: express.Express = express()

app.use(helmet())
app.use(cors({ origin: 'http://localhost:3000', credentials: true }))
app.use(morgan('dev'))
app.use(express.json())
app.use(cookieParser())

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', message: 'SnehoAyu API running' })
})

app.use('/auth', authRouter)
app.use('/baby', babyRouter)
app.use('/mother', motherRouter)
app.use('/dashboard', dashboardRouter)
app.use('/feeding', feedingRouter)
app.use('/vitals', vitalsRouter)
app.use('/growth', growthRouter)
app.use('/checklist', checklistRouter)
app.use('/onboarding', onboardingRouter)

app.use(errorHandler)

export default app