import express from 'express'
import Chemical from '../models/Chemical.js'

const router = express.Router()

// GET /api/chemicals - Search chemicals by query parameter 'q' (matches name or formula)
router.get('/', async (req, res) => {
  try {
    const { q } = req.query
    let query = {}
    
    if (q && q.trim() !== '') {
      const searchRegex = new RegExp(q.trim(), 'i')
      query = {
        $or: [
          { name: searchRegex },
          { formula: searchRegex }
        ]
      }
    }
    
    // Limit to 50 results to prevent overloading the network
    const chemicals = await Chemical.find(query).limit(50)
    res.json(chemicals)
  } catch (err) {
    console.error('Error searching chemicals:', err)
    res.status(500).json({ 
      message: 'Failed to search chemical database.', 
      error: err.message 
    })
  }
})

// GET /api/chemicals/:id - Fetch full details for a specific chemical by its MongoDB ID
router.get('/:id', async (req, res) => {
  try {
    const chemical = await Chemical.findById(req.params.id)
    if (!chemical) {
      return res.status(404).json({ message: 'Chemical not found in the database.' })
    }
    res.json(chemical)
  } catch (err) {
    console.error('Error retrieving chemical details:', err)
    res.status(500).json({ 
      message: 'Failed to retrieve chemical details.', 
      error: err.message 
    })
  }
})

// POST /api/chemicals - Create a new chemical in the database
router.post('/', async (req, res) => {
  try {
    const { name, formula, molarMass, physicalState, colour, density, hazards, storage, uses } = req.body

    // Validation
    if (!name || !formula || !molarMass || !physicalState || !colour || !density || !storage) {
      return res.status(400).json({ message: 'All fields except hazards and uses are required.' })
    }

    const numericMass = parseFloat(molarMass)
    if (isNaN(numericMass) || numericMass <= 0) {
      return res.status(400).json({ message: 'Molar Mass must be a positive number.' })
    }

    // Check duplicate name
    const existing = await Chemical.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } })
    if (existing) {
      return res.status(400).json({ message: 'A chemical with this name already exists.' })
    }

    // Parse array inputs (comma-separated strings or arrays)
    const parseArrayInput = (input) => {
      if (Array.isArray(input)) return input.map(item => item.trim()).filter(Boolean)
      if (typeof input === 'string') return input.split(',').map(item => item.trim()).filter(Boolean)
      return []
    }

    const chemical = new Chemical({
      name: name.trim(),
      formula: formula.trim(),
      molarMass: numericMass,
      physicalState: physicalState.trim(),
      colour: colour.trim(),
      density: density.trim(),
      storage: storage.trim(),
      hazards: parseArrayInput(hazards),
      uses: parseArrayInput(uses)
    })

    const savedChemical = await chemical.save()
    res.status(201).json(savedChemical)
  } catch (err) {
    console.error('Error adding chemical:', err)
    res.status(500).json({ 
      message: 'Failed to add chemical.', 
      error: err.message 
    })
  }
})

export default router;
