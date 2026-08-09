import express from 'express'
import Chemical from '../models/Chemical.js'
import https from 'https'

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

// Helper to make native https JSON requests
const fetchJson = (url) => {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try {
          resolve(JSON.parse(data))
        } catch (e) {
          reject(e)
        }
      })
    }).on('error', reject)
  })
}

// GET /api/chemicals/pubchem - Search global IUPAC / PubChem registry
router.get('/pubchem', async (req, res) => {
  try {
    const { q } = req.query
    if (!q || q.trim() === '') {
      return res.status(400).json({ message: 'Query parameter "q" is required.' })
    }

    const queryStr = q.trim()
    
    let properties = []
    let searchUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(queryStr)}/property/IUPACName,MolecularFormula,MolecularWeight/JSON`
    
    try {
      const data = await fetchJson(searchUrl)
      if (data && data.PropertyTable && data.PropertyTable.Properties) {
        properties = data.PropertyTable.Properties
      }
    } catch (err) {
      // If search by name fails, try by fastformula
      try {
        searchUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/fastformula/${encodeURIComponent(queryStr)}/property/IUPACName,MolecularFormula,MolecularWeight/JSON`
        const formulaData = await fetchJson(searchUrl)
        if (formulaData && formulaData.PropertyTable && formulaData.PropertyTable.Properties) {
          properties = formulaData.PropertyTable.Properties
        }
      } catch (errFormula) {
        return res.status(404).json({ message: 'Chemical not found in IUPAC / PubChem registry.' })
      }
    }

    if (!properties || properties.length === 0) {
      return res.status(404).json({ message: 'Chemical not found in IUPAC / PubChem registry.' })
    }

    const bestMatch = properties[0]
    
    // Normalization & Deductions
    const name = queryStr.charAt(0).toUpperCase() + queryStr.slice(1)
    const formula = bestMatch.MolecularFormula
    const molarMass = parseFloat(bestMatch.MolecularWeight)
    const iupacName = bestMatch.IUPACName || name

    const lowerName = name.toLowerCase()
    const lowerIupac = iupacName.toLowerCase()
    const lowerFormula = formula.toLowerCase()

    let hazards = ['Irritant']
    let storage = 'Store in a cool, dry place. Keep container tightly closed.'
    let physicalState = 'Solid'
    let colour = 'White'
    let density = 'N/A'

    // Deduce standard hazards and properties based on formula/name patterns
    if (lowerName.includes('acid') || lowerIupac.includes('acid') || formula.startsWith('H')) {
      hazards = ['Corrosive', 'Toxic']
      storage = 'Store in a dedicated acid cabinet. Keep away from strong bases.'
      physicalState = 'Liquid'
      colour = 'Colorless'
    } else if (lowerName.includes('hydroxide') || lowerIupac.includes('hydroxide')) {
      hazards = ['Corrosive']
      storage = 'Store in a dry location. Keep container tightly closed to prevent moisture absorption.'
    } else if (lowerFormula.includes('cu') || lowerFormula.includes('ba') || lowerFormula.includes('pb') || lowerFormula.includes('ag')) {
      hazards = ['Toxic', 'Environmental hazard']
      storage = 'Keep in a secure chemical cabinet. Dispose of as hazardous waste.'
    } else if (lowerFormula.includes('cl2') || lowerFormula.includes('o2') || lowerFormula.includes('n2')) {
      physicalState = 'Gas'
      colour = 'Colorless'
      storage = 'Store gas cylinder in a cool, well-ventilated location secured upright.'
      hazards = ['Safe']
      if (lowerFormula.includes('cl2')) {
        hazards = ['Toxic', 'Corrosive']
        colour = 'Greenish-yellow'
      }
    }

    res.json({
      name: name,
      formula: formula,
      molarMass: molarMass,
      iupacName: iupacName,
      physicalState: physicalState,
      colour: colour,
      density: density,
      hazards: hazards,
      storage: storage,
      uses: ['Laboratory reagent', 'Scientific study'],
      pubchemCID: bestMatch.CID
    })
  } catch (err) {
    console.error('PubChem search error:', err)
    res.status(500).json({ message: 'Failed to search IUPAC / PubChem registry.', error: err.message })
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
