import mongoose from 'mongoose'

const chemicalSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    unique: true, 
    index: true 
  },
  formula: { 
    type: String, 
    required: true, 
    index: true 
  },
  molarMass: { 
    type: Number, 
    required: true 
  },
  physicalState: { 
    type: String, 
    required: true 
  },
  colour: { 
    type: String, 
    required: true 
  },
  density: { 
    type: String, 
    required: true 
  },
  hazards: { 
    type: [String], 
    default: [] 
  },
  storage: { 
    type: String, 
    required: true 
  },
  uses: { 
    type: [String], 
    default: [] 
  }
}, {
  timestamps: true
})

export default mongoose.model('Chemical', chemicalSchema)
