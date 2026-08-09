import mongoose from 'mongoose'

const experimentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  description: {
    type: String,
    default: ''
  },
  reactants: {
    type: [String],
    default: []
  },
  products: {
    type: [String],
    default: []
  },
  steps: {
    type: [String],
    default: []
  },
  precautions: {
    type: [String],
    default: []
  },
  category: {
    type: String,
    enum: [
      'Qualitative Analysis',
      'Quantitative Analysis',
      'Synthesis Experiments',
      'Reaction-Based Experiments',
      'Electrochemistry Experiments'
    ],
    required: true,
    default: 'Reaction-Based Experiments'
  },
  analysisType: {
    type: String,
    enum: ['titration', 'yield', 'gravimetric', 'custom'],
    default: 'custom'
  },
  isCustom: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
})

export default mongoose.model('Experiment', experimentSchema)
