import express from 'express'
import Reaction from '../models/Reaction.js'

const router = express.Router()

// GET /api/reactions - Search reactions by query parameter 'q' (matches equation, reactants, products, or type)
router.get('/', async (req, res) => {
  try {
    const { q } = req.query
    let query = {}

    if (q && q.trim() !== '') {
      const trimmedQuery = q.trim()
      const searchRegex = new RegExp(trimmedQuery, 'i')
      
      query = {
        $or: [
          { equation: searchRegex },
          { type: searchRegex },
          { reactants: { $in: [searchRegex] } },
          { products: { $in: [searchRegex] } }
        ]
      }
    }

    // Limit to 50 results to prevent overloading the network
    const reactions = await Reaction.find(query).limit(50)
    res.json(reactions)
  } catch (err) {
    console.error('Error searching reactions:', err)
    res.status(500).json({
      message: 'Failed to search reactions database.',
      error: err.message
    })
  }
})

// GET /api/reactions/:id - Fetch full details for a specific reaction by MongoDB ID
router.get('/:id', async (req, res) => {
  try {
    const reaction = await Reaction.findById(req.params.id)
    if (!reaction) {
      return res.status(404).json({ message: 'Reaction not found in the database.' })
    }
    res.json(reaction)
  } catch (err) {
    console.error('Error retrieving reaction details:', err)
    res.status(500).json({
      message: 'Failed to retrieve reaction details.',
      error: err.message
    })
  }
})

export default router
