import mongoose from 'mongoose'

const reactionSchema = new mongoose.Schema({
  equation: {
    type: String,
    required: true,
    index: true
  },
  reactants: {
    type: [String],
    default: [],
    index: true
  },
  products: {
    type: [String],
    default: [],
    index: true
  },
  type: {
    type: String,
    required: true,
    index: true
  },
  observations: {
    type: String,
    default: ''
  },
  enthalpyChange: {
    type: Number, // Value in kJ/mol (can be positive or negative)
    default: null
  },
  isExothermic: {
    type: Boolean,
    default: false
  },
  conditions: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
})

export default mongoose.model('Reaction', reactionSchema)
