import express from 'express'
import Experiment from '../models/Experiment.js'

const router = express.Router()

// GET /api/experiments - Get all experiments (supports search by title, reactants/products, or equation parsing)
router.get('/', async (req, res) => {
  try {
    const { q } = req.query
    let query = {}

    if (q && q.trim() !== '') {
      const trimmedQuery = q.trim()
      const isEquation = trimmedQuery.includes('+') || trimmedQuery.includes('->') || trimmedQuery.includes('→') || trimmedQuery.includes('=')

      if (isEquation) {
        // Parse equation into LHS (reactants) and RHS (products)
        const parts = trimmedQuery.split(/->|→|=/)
        const lhs = parts[0]
        const rhs = parts[1] || ''

        // Helper to remove coefficients, physical states, and whitespace
        const cleanFormula = (formula) => {
          return formula.replace(/^[0-9\s]*/, '') // leading numbers
                        .replace(/\([a-zA-Z]+\)/g, '') // state phases like (aq), (s), (g)
                        .trim()
        }

        const queryReactants = lhs.split('+').map(cleanFormula).filter(Boolean)
        const queryProducts = rhs.split('+').map(cleanFormula).filter(Boolean)

        // Find experiments where the reactants or products overlap with our query
        const conditions = []
        if (queryReactants.length > 0) {
          conditions.push({ reactants: { $in: queryReactants.map(r => new RegExp(`^${r}$`, 'i')) } })
        }
        if (queryProducts.length > 0) {
          conditions.push({ products: { $in: queryProducts.map(p => new RegExp(`^${p}$`, 'i')) } })
        }

        if (conditions.length > 0) {
          query = { $or: conditions }
        }
      } else {
        const searchRegex = new RegExp(trimmedQuery, 'i')
        query = {
          $or: [
            { title: searchRegex },
            { description: searchRegex },
            { reactants: { $in: [searchRegex] } },
            { products: { $in: [searchRegex] } }
          ]
        }
      }
    }

    const experiments = await Experiment.find(query).sort({ isCustom: 1, title: 1 })
    res.json(experiments)
  } catch (err) {
    console.error('Error fetching experiments:', err)
    res.status(500).json({
      message: 'Failed to fetch experiments database.',
      error: err.message
    })
  }
})

// GET /api/experiments/:id - Fetch details for a specific experiment
router.get('/:id', async (req, res) => {
  try {
    const experiment = await Experiment.findById(req.params.id)
    if (!experiment) {
      return res.status(404).json({ message: 'Experiment not found.' })
    }
    res.json(experiment)
  } catch (err) {
    console.error('Error retrieving experiment details:', err)
    res.status(500).json({
      message: 'Failed to retrieve experiment details.',
      error: err.message
    })
  }
})

// POST /api/experiments - Create a new custom experiment
router.post('/', async (req, res) => {
  try {
    const { title, description, reactants, products, steps, precautions, analysisType } = req.body

    if (!title || !steps || steps.length === 0) {
      return res.status(400).json({ message: 'Experiment title and at least one procedure step are required.' })
    }

    // Check duplicate title
    const existing = await Experiment.findOne({ title: { $regex: new RegExp(`^${title.trim()}$`, 'i') } })
    if (existing) {
      return res.status(400).json({ message: 'An experiment with this title already exists.' })
    }

    const parseArrayInput = (input) => {
      if (Array.isArray(input)) return input.map(item => item.trim()).filter(Boolean)
      if (typeof input === 'string') return input.split(',').map(item => item.trim()).filter(Boolean)
      return []
    }

    const experiment = new Experiment({
      title: title.trim(),
      description: (description || '').trim(),
      reactants: parseArrayInput(reactants),
      products: parseArrayInput(products),
      steps: Array.isArray(steps) ? steps.map(s => s.trim()).filter(Boolean) : [],
      precautions: parseArrayInput(precautions),
      analysisType: analysisType || 'custom',
      isCustom: true
    })

    const savedExperiment = await experiment.save()
    res.status(201).json(savedExperiment)
  } catch (err) {
    console.error('Error creating experiment:', err)
    res.status(500).json({
      message: 'Failed to create experiment.',
      error: err.message
    })
  }
})

// DELETE /api/experiments/:id - Delete an experiment (only custom ones allowed)
router.delete('/:id', async (req, res) => {
  try {
    const experiment = await Experiment.findById(req.params.id)
    if (!experiment) {
      return res.status(404).json({ message: 'Experiment not found.' })
    }

    if (!experiment.isCustom) {
      return res.status(403).json({ message: 'Built-in experiments cannot be deleted.' })
    }

    await Experiment.findByIdAndDelete(req.params.id)
    res.json({ message: 'Experiment deleted successfully.', id: req.params.id })
  } catch (err) {
    console.error('Error deleting experiment:', err)
    res.status(500).json({
      message: 'Failed to delete experiment.',
      error: err.message
    })
  }
})

export default router
