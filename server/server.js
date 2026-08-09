import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import chemicalRoutes from './routes/chemicals.js'
import reactionRoutes from './routes/reactions.js'
import experimentRoutes from './routes/experiments.js'
import { seedIfNeeded } from './seed.js'

// Load environment variables
dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json())
app.use('/api/chemicals', chemicalRoutes)
app.use('/api/reactions', reactionRoutes)
app.use('/api/experiments', experimentRoutes)

// Connect to MongoDB
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/chemistry-app'
mongoose.connect(mongoUri)
  .then(async () => {
    console.log('✅ Connected to MongoDB successfully.')
    await seedIfNeeded()
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message)
    console.log('💡 Tip: Make sure your local MongoDB service is running, or check your MONGO_URI in server/.env')
  })

// Health-check endpoint (checks server and database status)
app.get('/api/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  res.json({
    status: 'ok',
    timestamp: new Date(),
    services: {
      server: 'Online',
      database: dbStatus
    }
  })
})

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({
    status: 'error',
    message: 'An unexpected backend error occurred.'
  })
})

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Express server running on http://localhost:${PORT}`)
})
