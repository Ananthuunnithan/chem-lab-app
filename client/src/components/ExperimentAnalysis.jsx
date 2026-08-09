import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { formatFormula } from './ChemicalDatabase.jsx'
import { formatEquationReact } from './ReactionAssistant.jsx'

export default function ExperimentAnalysis({ theme, experimentPreset, setExperimentPreset }) {
  // Navigation states: 'library' | 'workspace' | 'create'
  const [view, setView] = useState('library')
  const [experiments, setExperiments] = useState([])
  const [selectedExperiment, setSelectedExperiment] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('All')

  // Checklist state: stores checked steps for the active experiment
  const [checkedSteps, setCheckedSteps] = useState({})

  // Safety details state: aggregated hazards of involved chemicals
  const [chemicalSafetyInfo, setChemicalSafetyInfo] = useState([])

  // --- CALCULATION/ANALYSIS STATES ---
  // 1. Titration inputs
  const [titrationData, setTitrationData] = useState({
    analyteVolume: '25.0',
    titrantConcentration: '0.100',
    initialBurette: '0.00',
    finalBurette: ''
  })
  const [titrationResult, setTitrationResult] = useState(null)

  // 2. Stoichiometric Yield inputs
  const [yieldData, setYieldData] = useState({
    reactantUsed: '', 
    reactantMass: '', 
    productExpected: '', 
    productActualMass: '' 
  })
  const [yieldResult, setYieldResult] = useState(null)

  // 3. Gravimetric inputs
  const [gravimetricData, setGravimetricData] = useState({
    crucibleEmpty: '', 
    crucibleReactant: '', 
    crucibleResidue: '' 
  })
  const [gravimetricResult, setGravimetricResult] = useState(null)

  // --- CUSTOM EXPERIMENT CREATOR STATES ---
  const [newExp, setNewExp] = useState({
    title: '',
    description: '',
    reactants: [],
    products: [],
    steps: [''],
    precautions: [''],
    analysisType: 'custom',
    category: 'Reaction-Based Experiments'
  })
  const [chemQuery, setChemQuery] = useState('')
  const [chemSuggestions, setChemSuggestions] = useState([])
  const [activeSelectType, setActiveSelectType] = useState('reactants') // 'reactants' | 'products'
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')

  // Load experiments on search query change or when returning to library
  useEffect(() => {
    if (view === 'library') {
      fetchExperiments()
    }
  }, [view, searchQuery])

  // Load chemical list for dynamic custom autocomplete
  useEffect(() => {
    if (chemQuery.trim()) {
      const fetchSuggestions = async () => {
        try {
          const response = await axios.get(`/api/chemicals?q=${chemQuery}`)
          setChemSuggestions(response.data)
        } catch (err) {
          console.error('Error fetching autocomplete suggestions:', err)
        }
      }
      const delayFn = setTimeout(fetchSuggestions, 250)
      return () => clearTimeout(delayFn)
    } else {
      setChemSuggestions([])
    }
  }, [chemQuery])

  // Handle incoming preset launches from other tabs (like Reaction Assistant)
  useEffect(() => {
    if (experimentPreset) {
      handleSelectExperiment(experimentPreset)
      setExperimentPreset(null)
    }
  }, [experimentPreset])

  const fetchExperiments = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`/api/experiments?q=${searchQuery}`)
      setExperiments(response.data)
    } catch (err) {
      console.error('Error loading experiments:', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredExperiments = experiments.filter(exp => {
    if (selectedCategory === 'All') return true
    return exp.category === selectedCategory
  })

  // Handle selecting an experiment from the library list
  const handleSelectExperiment = async (exp) => {
    setSelectedExperiment(exp)
    setView('workspace')
    setCheckedSteps({})
    setTitrationResult(null)
    setYieldResult(null)
    setGravimetricResult(null)

    // Set default values for calculators
    if (exp.analysisType === 'titration') {
      setTitrationData({
        analyteVolume: '25.0',
        titrantConcentration: '0.100',
        initialBurette: '0.00',
        finalBurette: ''
      })
    } else if (exp.analysisType === 'yield') {
      setYieldData({
        reactantUsed: exp.reactants[0] || '',
        reactantMass: '',
        productExpected: exp.products[0] || '',
        productActualMass: ''
      })
    } else if (exp.analysisType === 'gravimetric') {
      setGravimetricData({
        crucibleEmpty: '',
        crucibleReactant: '',
        crucibleResidue: ''
      })
    }

    // Fetch hazards and storage recommendations from chemical database dynamically for involved reactants/products
    try {
      const chemicalsNeeded = [...exp.reactants, ...exp.products]
      const safetySheets = []
      
      for (const formula of chemicalsNeeded) {
        const res = await axios.get(`/api/chemicals?q=${formula}`)
        // Find exact match by formula or name
        const exactMatch = res.data.find(c => c.formula.toLowerCase() === formula.toLowerCase() || c.name.toLowerCase() === formula.toLowerCase())
        if (exactMatch) {
          safetySheets.push(exactMatch)
        } else {
          // Placeholder safety info if chemical is not in DB
          safetySheets.push({
            name: formula,
            formula: formula,
            hazards: ['General precaution'],
            storage: 'Store in standard lab containers at room temperature.',
            molarMass: 100.0 // fallback
          })
        }
      }
      setChemicalSafetyInfo(safetySheets)
    } catch (err) {
      console.error('Error collecting safety data:', err)
    }
  }

  // Delete custom experiment
  const handleDeleteExperiment = async (id, e) => {
    e.stopPropagation()
    if (!window.confirm('Are you sure you want to delete this custom experiment?')) return
    try {
      await axios.delete(`/api/experiments/${id}`)
      fetchExperiments()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete experiment')
    }
  }

  // Toggle procedure step completion
  const handleToggleStep = (index) => {
    setCheckedSteps(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  // Calculate procedure completion details
  const getProgressPercentage = () => {
    if (!selectedExperiment || !selectedExperiment.steps.length) return 0
    const checkedCount = Object.values(checkedSteps).filter(Boolean).length
    return Math.round((checkedCount / selectedExperiment.steps.length) * 100)
  }

  // --- CALCULATION HANDLERS ---
  const handleCalculateTitration = () => {
    const { analyteVolume, titrantConcentration, initialBurette, finalBurette } = titrationData
    const vA = parseFloat(analyteVolume)
    const cB = parseFloat(titrantConcentration)
    const vBInit = parseFloat(initialBurette)
    const vBFinal = parseFloat(finalBurette)

    if (isNaN(vA) || isNaN(cB) || isNaN(vBInit) || isNaN(vBFinal) || vBFinal < vBInit || vA <= 0 || cB <= 0) {
      alert('Please fill in all values with valid positive numbers. Final volume must be greater than initial volume.')
      return
    }

    const volumeTitrant = vBFinal - vBInit
    // Assuming 1:1 stoichiometry
    const analyteConcentration = (cB * volumeTitrant) / vA
    
    // Find solute molar mass
    let molarMass = 36.46
    const solute = selectedExperiment.reactants.find(r => r.toLowerCase() === 'hcl') || 'HCl'
    const chemRecord = chemicalSafetyInfo.find(c => c.formula.toLowerCase() === solute.toLowerCase())
    if (chemRecord) {
      molarMass = chemRecord.molarMass
    }

    const molesAnalyte = (analyteConcentration * vA) / 1000
    const massAnalyte = molesAnalyte * molarMass

    setTitrationResult({
      volumeUsed: volumeTitrant.toFixed(2),
      concentration: analyteConcentration.toFixed(4),
      moles: molesAnalyte.toFixed(6),
      mass: massAnalyte.toFixed(4),
      soluteName: solute,
      molarMass: molarMass
    })
  }

  const handleCalculateYield = () => {
    const { reactantUsed, reactantMass, productExpected, productActualMass } = yieldData
    const mReact = parseFloat(reactantMass)
    const mProdActual = parseFloat(productActualMass)

    if (!reactantUsed || !productExpected || isNaN(mReact) || isNaN(mProdActual) || mReact <= 0 || mProdActual <= 0) {
      alert('Please enter valid reactants/products and positive weights.')
      return
    }

    const reactChem = chemicalSafetyInfo.find(c => c.formula.toLowerCase() === reactantUsed.toLowerCase() || c.name.toLowerCase() === reactantUsed.toLowerCase())
    const prodChem = chemicalSafetyInfo.find(c => c.formula.toLowerCase() === productExpected.toLowerCase() || c.name.toLowerCase() === productExpected.toLowerCase())

    let mmReact = reactChem ? reactChem.molarMass : 55.85 
    let mmProd = prodChem ? prodChem.molarMass : 63.55 

    const molesReact = mReact / mmReact
    const molesProdExpected = molesReact
    const theoreticalProdMass = molesProdExpected * mmProd
    const percentageYield = (mProdActual / theoreticalProdMass) * 100

    setYieldResult({
      reactantMolarMass: mmReact,
      productMolarMass: mmProd,
      molesReactant: molesReact.toFixed(4),
      theoreticalMass: theoreticalProdMass.toFixed(3),
      percentYield: percentageYield.toFixed(1)
    })
  }

  const handleCalculateGravimetric = () => {
    const { crucibleEmpty, crucibleReactant, crucibleResidue } = gravimetricData
    const mEmpty = parseFloat(crucibleEmpty)
    const mReactantTotal = parseFloat(crucibleReactant)
    const mResidueTotal = parseFloat(crucibleResidue)

    if (isNaN(mEmpty) || isNaN(mReactantTotal) || isNaN(mResidueTotal) || mEmpty <= 0 || mReactantTotal <= mEmpty || mResidueTotal < mEmpty) {
      alert('Please enter valid positive masses. Ensure Crucible + Reactant is greater than empty crucible weight.')
      return
    }

    const netReactant = mReactantTotal - mEmpty
    const netResidue = mResidueTotal - mEmpty
    const massLoss = netReactant - netResidue

    const isDecomp = selectedExperiment.title.toLowerCase().includes('decomposition') || selectedExperiment.reactants.includes('CaCO3')
    
    let resultDetails = {}

    if (isDecomp) {
      const initialCaCO3Moles = netReactant / 100.09
      const theoreticalCO2Loss = initialCaCO3Moles * 44.01
      const percentDecomp = (massLoss / theoreticalCO2Loss) * 100
      
      resultDetails = {
        label: 'Thermal Decomposition Analysis (CaCO₃)',
        reactantWeight: netReactant.toFixed(4),
        residueWeight: netResidue.toFixed(4),
        gasEvolvedWeight: massLoss.toFixed(4),
        theoreticalLoss: theoreticalCO2Loss.toFixed(4),
        completionRate: Math.min(percentDecomp, 100).toFixed(1),
        indicatorLabel: 'Carbon Dioxide (CO₂) Loss Completion'
      }
    } else {
      const molesBaSO4 = netResidue / 233.39
      const gramsBaCl2 = molesBaSO4 * 208.23
      const molarityBaCl2 = molesBaSO4 / 0.025 

      resultDetails = {
        label: 'Precipitation Gravimetric Analysis (BaSO₄)',
        reactantWeight: netReactant.toFixed(4), 
        residueWeight: netResidue.toFixed(4), 
        analyteMoles: molesBaSO4.toFixed(6),
        analyteGrams: gramsBaCl2.toFixed(4),
        analyteMolarity: molarityBaCl2.toFixed(4),
        completionRate: '100.0', 
        indicatorLabel: 'Precipitate Purity / Stoichiometric Factor'
      }
    }

    setGravimetricResult(resultDetails)
  }

  // --- REPORT GENERATOR ---
  const handleDownloadReport = () => {
    if (!selectedExperiment) return

    let resultSection = ''
    if (selectedExperiment.analysisType === 'titration' && titrationResult) {
      resultSection = `
=== ANALYSIS RESULTS ===
Titrant Volume Hydrated: ${titrationResult.volumeUsed} mL
Calculated Concentration of Unknown: ${titrationResult.concentration} M
Total Moles of Analyte Reacted: ${titrationResult.moles} mol
Calculated Solute Mass in Sample: ${titrationResult.mass} grams (${titrationResult.soluteName}, Molar Mass: ${titrationResult.molarMass} g/mol)
      `
    } else if (selectedExperiment.analysisType === 'yield' && yieldResult) {
      resultSection = `
=== ANALYSIS RESULTS ===
Reactant mass: ${yieldData.reactantMass} g (${yieldResult.molesReactant} moles)
Expected product mass (Theoretical): ${yieldResult.theoreticalMass} g
Actual product mass recovered: ${yieldData.productActualMass} g
Percentage Yield: ${yieldResult.percentYield}%
      `
    } else if (selectedExperiment.analysisType === 'gravimetric' && gravimetricResult) {
      resultSection = `
=== ANALYSIS RESULTS ===
${gravimetricResult.label}
Reactant weight: ${gravimetricResult.reactantWeight} g
Residue/Precipitate weight recovered: ${gravimetricResult.residueWeight} g
Completion Rate / Yield percentage: ${gravimetricResult.completionRate}%
      `
    } else {
      resultSection = `
=== ANALYSIS RESULTS ===
No active chemical analysis calculation performed.
      `
    }

    const reportContent = `
==================================================
        LABORATORY EXPERIMENT ANALYSIS REPORT
==================================================
Date: ${new Date().toLocaleDateString()}
Experiment: ${selectedExperiment.title}
Objective: ${selectedExperiment.description}

Reactants: ${selectedExperiment.reactants.join(', ')}
Products: ${selectedExperiment.products.join(', ')}

=== PROCEDURE LOG ===
Progress: ${getProgressPercentage()}% of steps completed.
Completed Steps count: ${Object.values(checkedSteps).filter(Boolean).length} of ${selectedExperiment.steps.length}

${resultSection}
=== GENERAL SAFETY PRECAUTIONS ===
${selectedExperiment.precautions.map((p, idx) => `${idx + 1}. [ ] ${p}`).join('\n')}

Report generated by Digital Chemistry Lab Assistant.
==================================================
    `

    const element = document.createElement("a");
    const file = new Blob([reportContent], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `${selectedExperiment.title.replace(/\s+/g, '_')}_LabReport.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  }

  // --- CUSTOM EXPERIMENT CREATOR ---
  const handleAddStepField = () => {
    setNewExp(prev => ({ ...prev, steps: [...prev.steps, ''] }))
  }

  const handleRemoveStepField = (index) => {
    if (newExp.steps.length === 1) return
    const updated = [...newExp.steps]
    updated.splice(index, 1)
    setNewExp(prev => ({ ...prev, steps: updated }))
  }

  const handleStepValueChange = (index, val) => {
    const updated = [...newExp.steps]
    updated[index] = val
    setNewExp(prev => ({ ...prev, steps: updated }))
  }

  const handleAddPrecautionField = () => {
    setNewExp(prev => ({ ...prev, precautions: [...prev.precautions, ''] }))
  }

  const handleRemovePrecautionField = (index) => {
    if (newExp.precautions.length === 1) return
    const updated = [...newExp.precautions]
    updated.splice(index, 1)
    setNewExp(prev => ({ ...prev, precautions: updated }))
  }

  const handlePrecautionValueChange = (index, val) => {
    const updated = [...newExp.precautions]
    updated[index] = val
    setNewExp(prev => ({ ...prev, precautions: updated }))
  }

  const handleSelectAutocomplete = (chem) => {
    const key = activeSelectType
    if (!newExp[key].includes(chem.formula)) {
      setNewExp(prev => ({
        ...prev,
        [key]: [...prev[key], chem.formula]
      }))
    }
    setChemQuery('')
    setChemSuggestions([])
  }

  const handleRemoveFormula = (type, formula) => {
    setNewExp(prev => ({
      ...prev,
      [type]: prev[type].filter(item => item !== formula)
    }))
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setFormSuccess('')

    if (!newExp.title.trim()) {
      setFormError('Please enter a title for the experiment.')
      return
    }

    if (newExp.steps.filter(s => s.trim()).length === 0) {
      setFormError('Please write down at least one step for the procedure.')
      return
    }

    try {
      const submissionData = {
        ...newExp,
        steps: newExp.steps.filter(s => s.trim()),
        precautions: newExp.precautions.filter(p => p.trim())
      }
      const response = await axios.post('/api/experiments', submissionData)
      setFormSuccess(`Experiment "${response.data.title}" successfully added to library!`)
      
      setNewExp({
        title: '',
        description: '',
        reactants: [],
        products: [],
        steps: [''],
        precautions: [''],
        analysisType: 'custom',
        category: 'Reaction-Based Experiments'
      })

      setTimeout(() => {
        setView('library')
        setFormSuccess('')
      }, 1500)
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create experiment. Ensure the title is unique.')
    }
  }

  const determineRequiredPPE = () => {
    if (!selectedExperiment) return []
    const ppe = ['goggles', 'labcoat', 'gloves'] 
    
    const formulas = [...selectedExperiment.reactants, ...selectedExperiment.products].map(f => f.toLowerCase())
    const hasCorrosive = chemicalSafetyInfo.some(c => c.hazards && c.hazards.some(h => ['corrosive', 'irritant', 'toxic'].includes(h.toLowerCase())))
    const hasGaseous = chemicalSafetyInfo.some(c => c.physicalState && c.physicalState.toLowerCase() === 'gas')
    const toxicList = ['cl2', 'nh3', 'hno3', 'h2so4', 'bacl2', 'kmno4']
    const needsFumeHood = hasGaseous || toxicList.some(item => formulas.includes(item))

    if (needsFumeHood) {
      ppe.push('hood')
    }
    return ppe
  }

  return (
    <div className="fade-in-element">
      {/* Navigation header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div className="d-flex gap-2">
          <button
            onClick={() => setView('library')}
            className={`btn btn-sm ${view === 'library' ? 'btn-glow-primary' : 'btn-glass-secondary'}`}
          >
            <i className="bi bi-folder-fill me-1"></i>Experiment Library
          </button>
          <button
            onClick={() => setView('create')}
            className={`btn btn-sm ${view === 'create' ? 'btn-glow-primary' : 'btn-glass-secondary'}`}
          >
            <i className="bi bi-plus-lg me-1"></i>New Experiment
          </button>
          {selectedExperiment && (
            <button
              onClick={() => setView('workspace')}
              className={`btn btn-sm ${view === 'workspace' ? 'btn-glow-primary' : 'btn-glass-secondary'}`}
            >
              <i className="bi bi-activity me-1"></i>Workspace ({selectedExperiment.reactants.join(' + ')})
            </button>
          )}
        </div>

        {view === 'library' && (
          <div className="position-relative" style={{ width: '280px' }}>
            <i className="bi bi-search position-absolute top-50 start-3 translate-middle-y text-muted ms-2"></i>
            <input
              type="text"
              placeholder="Search experiments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control ps-5 form-control-sm py-2"
            />
          </div>
        )}
      </div>

      {/* --- 1. EXPERIMENT LIBRARY VIEW --- */}
      {view === 'library' && (
        <div>
          {/* Category filter tabs */}
          <div className="glass-panel p-2 mb-4 d-flex gap-2 overflow-auto flex-wrap scrollbar-hidden">
            {['All', 'Qualitative Analysis', 'Quantitative Analysis', 'Synthesis Experiments', 'Reaction-Based Experiments', 'Electrochemistry Experiments'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`btn btn-sm py-2 px-3 text-nowrap rounded-3 transition-all border-0 ${
                  selectedCategory === cat 
                    ? 'btn-glow-primary' 
                    : 'btn-glass-secondary text-light'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="row g-4">
            {loading ? (
              <div className="col-12 text-center py-5">
                <div className="spinner-border text-info" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="text-muted mt-2">Retrieving laboratory experiments...</p>
              </div>
            ) : filteredExperiments.length === 0 ? (
              <div className="col-12 text-center py-5 glass-panel">
                <i className="bi bi-journal-x fs-1 text-muted"></i>
                <h5 className="text-bright mt-3">No experiments found</h5>
                <p className="text-muted">No experiments match the selected category.</p>
              </div>
            ) : (
              filteredExperiments.map((exp) => {
                const eq = `${exp.reactants.join(' + ')} -> ${exp.products.join(' + ')}`
              return (
                <div key={exp._id} className="col-12 col-md-6">
                  <div
                    onClick={() => handleSelectExperiment(exp)}
                    className="glass-panel p-4 h-100 d-flex flex-column justify-content-between glass-card"
                    style={{ cursor: 'pointer' }}
                  >
                    <div>
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <span className={`badge ${exp.isCustom ? 'badge-info-custom' : 'badge-success-custom'} text-capitalize`}>
                          {exp.isCustom ? 'Custom' : 'Standard'} Lab
                        </span>
                        {exp.isCustom && (
                          <button
                            onClick={(e) => handleDeleteExperiment(exp._id, e)}
                            className="btn btn-sm btn-outline-danger border-0 p-1 lh-1"
                            title="Delete custom experiment"
                          >
                            <i className="bi bi-trash-fill fs-6"></i>
                          </button>
                        )}
                      </div>
                      <h4 className="text-bright fw-semibold mb-2">{exp.title}</h4>
                      <p className="text-muted small mb-3 line-clamp-2">{exp.description}</p>
                      
                      <div className="glass-panel px-3 py-2 bg-dark bg-opacity-25 rounded mb-3 text-center">
                        <span className="text-muted small d-block mb-1">Chemical Equation:</span>
                        <div className="text-info font-monospace small">
                          {formatEquationReact(eq)}
                        </div>
                      </div>
                    </div>

                    <div className="d-flex justify-content-between align-items-center mt-2 border-top border-secondary border-opacity-10 pt-3">
                      <span className="small text-muted text-capitalize">
                        <i className="bi bi-calculator me-1"></i>Analysis: {exp.analysisType}
                      </span>
                      <button className="btn btn-sm btn-glow-primary py-1 px-3">
                        Launch Workspace <i className="bi bi-arrow-right-short ms-1"></i>
                      </button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    )}

      {/* --- 2. ACTIVE EXPERIMENT WORKSPACE VIEW --- */}
      {view === 'workspace' && selectedExperiment && (
        <div className="row g-4">
          <div className="col-12">
            <div className="glass-panel p-4 mb-2">
              <span className="badge badge-success-custom mb-2">Active Lab Sheet</span>
              <h2 className="text-bright fw-bold mb-1">{selectedExperiment.title}</h2>
              <p className="text-muted mb-3">{selectedExperiment.description}</p>
              
              <div className="d-flex flex-wrap align-items-center gap-2 gap-md-4 py-2 border-top border-secondary border-opacity-10 mt-3 pt-3">
                <div>
                  <span className="text-muted small d-block">Reaction Equation:</span>
                  <span className="text-bright font-monospace">{formatEquationReact(selectedExperiment.reactants.join(' + ') + ' -> ' + selectedExperiment.products.join(' + '))}</span>
                </div>
                <div className="ms-md-auto text-end">
                  <span className="text-muted small d-block">Procedural Progress</span>
                  <div className="d-flex align-items-center gap-2">
                    <div className="progress" style={{ width: '120px', height: '8px', backgroundColor: 'rgba(255,255,255,0.05)' }}>
                      <div
                        className="progress-bar bg-info"
                        role="progressbar"
                        style={{ width: `${getProgressPercentage()}%` }}
                        aria-valuenow={getProgressPercentage()}
                        aria-valuemin="0"
                        aria-valuemax="100"
                      ></div>
                    </div>
                    <span className="text-bright fw-semibold small">{getProgressPercentage()}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* LEFT: Safety & Checklist */}
          <div className="col-12 col-lg-7">
            {/* Safety Board */}
            <div className="glass-panel p-4 mb-4">
              <h4 className="text-bright fw-semibold mb-3 text-warning">
                <i className="bi bi-shield-fill-exclamation me-2"></i>Safety Alert Board
              </h4>
              
              {/* PPE Icons */}
              <div className="row g-2 mb-4">
                <div className="col-3">
                  <div className={`p-2 text-center rounded border ${determineRequiredPPE().includes('goggles') ? 'border-info text-info bg-info bg-opacity-10' : 'border-secondary border-opacity-25 text-muted'}`}>
                    <i className="bi bi-eyeglasses fs-3 d-block mb-1"></i>
                    <span className="small d-block" style={{ fontSize: '0.75rem' }}>Goggles</span>
                  </div>
                </div>
                <div className="col-3">
                  <div className={`p-2 text-center rounded border ${determineRequiredPPE().includes('labcoat') ? 'border-info text-info bg-info bg-opacity-10' : 'border-secondary border-opacity-25 text-muted'}`}>
                    <i className="bi bi-person-workspace fs-3 d-block mb-1"></i>
                    <span className="small d-block" style={{ fontSize: '0.75rem' }}>Lab Coat</span>
                  </div>
                </div>
                <div className="col-3">
                  <div className={`p-2 text-center rounded border ${determineRequiredPPE().includes('gloves') ? 'border-info text-info bg-info bg-opacity-10' : 'border-secondary border-opacity-25 text-muted'}`}>
                    <i className="bi bi-hand-thumbs-up fs-3 d-block mb-1"></i>
                    <span className="small d-block" style={{ fontSize: '0.75rem' }}>Gloves</span>
                  </div>
                </div>
                <div className="col-3">
                  <div className={`p-2 text-center rounded border ${determineRequiredPPE().includes('hood') ? 'border-danger text-danger bg-danger bg-opacity-10 animate-pulse' : 'border-secondary border-opacity-25 text-muted'}`}>
                    <i className="bi bi-wind fs-3 d-block mb-1"></i>
                    <span className="small d-block" style={{ fontSize: '0.75rem' }}>Fume Hood</span>
                  </div>
                </div>
              </div>

              {/* Chemical-Specific Hazard Cards */}
              <div className="d-flex flex-column gap-2 mb-3">
                {chemicalSafetyInfo.map((chem, idx) => (
                  <div key={`${chem.formula}-${idx}`} className="p-3 bg-dark bg-opacity-20 border border-secondary border-opacity-10 rounded">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="text-bright font-monospace fw-semibold">{formatFormula(chem.formula)} - {chem.name}</span>
                      <div className="d-flex gap-1">
                        {chem.hazards && chem.hazards.map((haz, i) => (
                          <span key={i} className="badge badge-hazard text-capitalize font-monospace" style={{ fontSize: '0.7rem' }}>
                            {haz}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="text-muted small d-block">
                      <strong>Storage & Handling:</strong> {chem.storage}
                    </span>
                  </div>
                ))}
              </div>

              {/* Precaution Notes */}
              {selectedExperiment.precautions && selectedExperiment.precautions.length > 0 && (
                <div className="p-3 bg-warning bg-opacity-10 border border-warning border-opacity-25 text-warning rounded-3 small">
                  <h6 className="fw-semibold mb-2"><i className="bi bi-exclamation-triangle-fill me-1"></i>General Precautions:</h6>
                  <ul className="mb-0 ps-3">
                    {selectedExperiment.precautions.map((p, idx) => (
                      <li key={idx} className="mb-1">{p}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Checklist */}
            <div className="glass-panel p-4">
              <h4 className="text-bright fw-semibold mb-3 text-info">
                <i className="bi bi-list-check me-2"></i>Interactive Laboratory Checklist
              </h4>
              
              <div className="d-flex flex-column gap-2">
                {selectedExperiment.steps.map((step, idx) => {
                  const isChecked = !!checkedSteps[idx]
                  const isCurrent = idx === 0 || !!checkedSteps[idx - 1]
                  return (
                    <div
                      key={idx}
                      onClick={() => handleToggleStep(idx)}
                      className={`p-3 rounded border transition-all cursor-pointer ${
                        isChecked 
                          ? 'bg-success bg-opacity-5 border-success border-opacity-20 text-muted text-decoration-line-through' 
                          : isCurrent
                            ? 'bg-light bg-opacity-5 border-info border-opacity-50 text-bright'
                            : 'bg-light bg-opacity-5 border-secondary border-opacity-10 text-muted'
                      }`}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="d-flex gap-3 align-items-start">
                        <div className="mt-1">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}} 
                            className="form-check-input border-secondary cursor-pointer"
                            style={{ width: '1.1rem', height: '1.1rem' }}
                          />
                        </div>
                        <div>
                          <span className={`badge mb-1 ${isChecked ? 'bg-secondary' : isCurrent ? 'bg-info text-dark' : 'bg-dark'}`}>
                            Step {idx + 1}
                          </span>
                          <p className="mb-0 small">{step}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Analysis Console */}
          <div className="col-12 col-lg-5">
            <div className="glass-panel p-4 h-100 d-flex flex-column justify-content-between">
              <div>
                <h4 className="text-bright fw-semibold mb-3 text-success">
                  <i className="bi bi-calculator-fill me-2"></i>Laboratory Analysis Console
                </h4>
                
                {/* --- CALCULATORS --- */}
                {selectedExperiment.analysisType === 'titration' && (
                  <div className="mb-4">
                    <p className="text-muted small">Perform chemical concentration calculations based on titrated volume.</p>
                    
                    <div className="mb-3">
                      <label className="form-label">Analyte Volume (Pipetted Flask) (mL)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={titrationData.analyteVolume}
                        onChange={(e) => setTitrationData({ ...titrationData, analyteVolume: e.target.value })}
                        placeholder="e.g. 25.0"
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Titrant Concentration (Burette Solution) (M)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={titrationData.titrantConcentration}
                        onChange={(e) => setTitrationData({ ...titrationData, titrantConcentration: e.target.value })}
                        placeholder="e.g. 0.100"
                      />
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label">Burette Start (mL)</label>
                        <input
                          type="number"
                          className="form-control"
                          value={titrationData.initialBurette}
                          onChange={(e) => setTitrationData({ ...titrationData, initialBurette: e.target.value })}
                          placeholder="0.00"
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Burette End (mL)</label>
                        <input
                          type="number"
                          className="form-control"
                          value={titrationData.finalBurette}
                          onChange={(e) => setTitrationData({ ...titrationData, finalBurette: e.target.value })}
                          placeholder="e.g. 23.50"
                        />
                      </div>
                    </div>

                    <button onClick={handleCalculateTitration} className="btn btn-glow-primary w-100 btn-sm py-2">
                      <i className="bi bi-activity me-1"></i>Analyze Titration
                    </button>

                    {titrationResult && (
                      <div className="mt-4 p-3 bg-dark bg-opacity-35 border border-success border-opacity-20 rounded fade-in-element">
                        <h5 className="text-success fw-bold mb-2">Neutralization Report</h5>
                        <div className="small text-muted d-flex flex-column gap-1 mb-3">
                          <div className="d-flex justify-content-between">
                            <span>Titrant volume used:</span>
                            <span className="text-bright font-monospace">{titrationResult.volumeUsed} mL</span>
                          </div>
                          <div className="d-flex justify-content-between">
                            <span>Molarity of {formatFormula(titrationResult.soluteName)} analyte:</span>
                            <span className="text-info font-monospace fw-bold">{titrationResult.concentration} M</span>
                          </div>
                          <div className="d-flex justify-content-between">
                            <span>Moles reacted:</span>
                            <span className="text-bright font-monospace">{titrationResult.moles} mol</span>
                          </div>
                          <div className="d-flex justify-content-between">
                            <span>Solute mass in sample:</span>
                            <span className="text-bright font-monospace">{titrationResult.mass} g</span>
                          </div>
                        </div>

                        {/* Titration curve */}
                        <div className="text-center bg-black bg-opacity-40 p-2 rounded">
                          <span className="small text-muted d-block mb-1">Standard Neutralization Curve</span>
                          <svg viewBox="0 0 200 100" width="100%" height="80" className="mt-1">
                            <line x1="20" y1="10" x2="20" y2="90" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                            <line x1="20" y1="90" x2="190" y2="90" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                            <line x1="100" y1="10" x2="100" y2="90" stroke="rgba(0, 242, 254, 0.15)" strokeWidth="1" strokeDasharray="2,2" />
                            <path d="M 20 85 C 70 85, 85 85, 95 80 C 100 70, 100 30, 105 20 C 115 15, 130 15, 190 15" fill="none" stroke="#00f2fe" strokeWidth="2" />
                            <circle cx="100" cy="50" r="4" fill="#00f2fe" />
                            <text x="10" y="20" fill="rgba(255,255,255,0.4)" fontSize="6">pH 14</text>
                            <text x="10" y="53" fill="rgba(255,255,255,0.4)" fontSize="6">pH 7</text>
                            <text x="10" y="88" fill="rgba(255,255,255,0.4)" fontSize="6">pH 1</text>
                            <text x="105" y="52" fill="#00f2fe" fontSize="6" fontWeight="bold">Equivalence Point (pH 7.00)</text>
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedExperiment.analysisType === 'yield' && (
                  <div className="mb-4">
                    <p className="text-muted small">Identify stoichiometric coefficients and measure reaction percentage yield.</p>
                    
                    <div className="mb-3">
                      <label className="form-label">Limiting Reactant Formula ({selectedExperiment.reactants[0]})</label>
                      <input
                        type="text"
                        className="form-control font-monospace"
                        value={yieldData.reactantUsed}
                        onChange={(e) => setYieldData({ ...yieldData, reactantUsed: e.target.value })}
                        placeholder="Reactant Formula"
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Reactant Weight Added (g)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={yieldData.reactantMass}
                        onChange={(e) => setYieldData({ ...yieldData, reactantMass: e.target.value })}
                        placeholder="e.g. 5.0"
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Recovered Product Formula ({selectedExperiment.products[0] || selectedExperiment.products[1]})</label>
                      <input
                        type="text"
                        className="form-control font-monospace"
                        value={yieldData.productExpected}
                        onChange={(e) => setYieldData({ ...yieldData, productExpected: e.target.value })}
                        placeholder="Product Formula"
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Actual Product Mass Obtained (g)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={yieldData.productActualMass}
                        onChange={(e) => setYieldData({ ...yieldData, productActualMass: e.target.value })}
                        placeholder="e.g. 4.5"
                      />
                    </div>

                    <button onClick={handleCalculateYield} className="btn btn-glow-primary w-100 btn-sm py-2">
                      <i className="bi bi-activity me-1"></i>Analyze Stoichiometric Yield
                    </button>

                    {yieldResult && (
                      <div className="mt-4 p-3 bg-dark bg-opacity-35 border border-success border-opacity-20 rounded fade-in-element">
                        <h5 className="text-success fw-bold mb-2">Yield Analysis Report</h5>
                        
                        <div className="row align-items-center">
                          <div className="col-8">
                            <div className="small text-muted d-flex flex-column gap-1">
                              <div>Reactant Molar Mass: <span className="text-bright font-monospace">{yieldResult.reactantMolarMass} g/mol</span></div>
                              <div>Product Molar Mass: <span className="text-bright font-monospace">{yieldResult.productMolarMass} g/mol</span></div>
                              <div>Theoretical Yield: <span className="text-info font-monospace fw-bold">{yieldResult.theoreticalMass} g</span></div>
                              <div>Actual Yield: <span className="text-bright font-monospace">{yieldData.productActualMass} g</span></div>
                            </div>
                          </div>
                          
                          <div className="col-4 text-center">
                            <div className="position-relative d-inline-block">
                              <svg width="70" height="70">
                                <circle cx="35" cy="35" r="28" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
                                <circle cx="35" cy="35" r="28" fill="none" 
                                  stroke={parseFloat(yieldResult.percentYield) > 80 ? '#34d399' : parseFloat(yieldResult.percentYield) > 50 ? '#fbbf24' : '#f87171'} 
                                  strokeWidth="6" 
                                  strokeDasharray={`${2 * Math.PI * 28}`} 
                                  strokeDashoffset={`${2 * Math.PI * 28 * (1 - Math.min(parseFloat(yieldResult.percentYield), 100) / 100)}`}
                                  transform="rotate(-90 35 35)"
                                  strokeLinecap="round"
                                />
                              </svg>
                              <div className="position-absolute top-50 start-50 translate-middle text-bright fw-bold font-monospace" style={{ fontSize: '0.8rem' }}>
                                {yieldResult.percentYield}%
                              </div>
                            </div>
                            <span className="d-block small text-muted mt-1" style={{ fontSize: '0.65rem' }}>Reaction Yield</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedExperiment.analysisType === 'gravimetric' && (
                  <div className="mb-4">
                    <p className="text-muted small">Record dry crucible weights to compute volatile gas loss or precipitate yield.</p>
                    
                    <div className="mb-3">
                      <label className="form-label">Crucible Empty Mass (g)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={gravimetricData.crucibleEmpty}
                        onChange={(e) => setGravimetricData({ ...gravimetricData, crucibleEmpty: e.target.value })}
                        placeholder="e.g. 15.242"
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Crucible + Reactant Mass (g)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={gravimetricData.crucibleReactant}
                        onChange={(e) => setGravimetricData({ ...gravimetricData, crucibleReactant: e.target.value })}
                        placeholder="e.g. 17.584"
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Crucible + Dried Residue Mass (g)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={gravimetricData.crucibleResidue}
                        onChange={(e) => setGravimetricData({ ...gravimetricData, crucibleResidue: e.target.value })}
                        placeholder="e.g. 16.556"
                      />
                    </div>

                    <button onClick={handleCalculateGravimetric} className="btn btn-glow-primary w-100 btn-sm py-2">
                      <i className="bi bi-activity me-1"></i>Analyze Weights
                    </button>

                    {gravimetricResult && (
                      <div className="mt-4 p-3 bg-dark bg-opacity-35 border border-success border-opacity-20 rounded fade-in-element">
                        <h5 className="text-success fw-bold mb-2">{gravimetricResult.label}</h5>
                        
                        <div className="small text-muted d-flex flex-column gap-1 mb-3">
                          <div className="d-flex justify-content-between">
                            <span>Net reactant powder mass:</span>
                            <span className="text-bright font-monospace">{gravimetricResult.reactantWeight} g</span>
                          </div>
                          <div className="d-flex justify-content-between">
                            <span>Dry residue/precipitate mass:</span>
                            <span className="text-bright font-monospace">{gravimetricResult.residueWeight} g</span>
                          </div>
                          {gravimetricResult.gasEvolvedWeight && (
                            <div className="d-flex justify-content-between">
                              <span>Volatile gas weight lost:</span>
                              <span className="text-info font-monospace fw-bold">{gravimetricResult.gasEvolvedWeight} g</span>
                            </div>
                          )}
                          {gravimetricResult.analyteMolarity && (
                            <>
                              <div className="d-flex justify-content-between">
                                <span>Solute weight in sample:</span>
                                <span className="text-info font-monospace fw-bold">{gravimetricResult.analyteGrams} g</span>
                              </div>
                              <div className="d-flex justify-content-between">
                                <span>Molarity of target analyte:</span>
                                <span className="text-info font-monospace fw-bold">{gravimetricResult.analyteMolarity} M</span>
                              </div>
                            </>
                          )}
                        </div>

                        <div className="p-2 bg-black bg-opacity-30 rounded text-center">
                          <span className="small text-muted d-block mb-1">{gravimetricResult.indicatorLabel}</span>
                          <div className="progress" style={{ height: '14px', backgroundColor: 'rgba(255,255,255,0.05)' }}>
                            <div
                              className="progress-bar bg-success progress-bar-striped progress-bar-animated"
                              role="progressbar"
                              style={{ width: `${gravimetricResult.completionRate}%` }}
                              aria-valuenow={gravimetricResult.completionRate}
                              aria-valuemin="0"
                              aria-valuemax="100"
                            >
                              <span className="text-dark fw-bold font-monospace" style={{ fontSize: '0.65rem' }}>{gravimetricResult.completionRate}%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedExperiment.analysisType === 'custom' && (
                  <div className="p-3 bg-dark bg-opacity-35 rounded text-center my-4">
                    <i className="bi bi-tools text-muted fs-3 mb-2 d-block"></i>
                    <h6 className="text-bright">General Observation Experiment</h6>
                    <p className="text-muted small mb-0">No active math template is configured. Click below to compile your report sheet manually.</p>
                  </div>
                )}
              </div>

              <div className="border-top border-secondary border-opacity-10 pt-3 mt-4">
                <button
                  onClick={handleDownloadReport}
                  className="btn btn-outline-info w-100 btn-sm py-2"
                >
                  <i className="bi bi-file-earmark-arrow-down-fill me-1"></i>Compile & Download Lab Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- 3. CUSTOM EXPERIMENT CREATOR VIEW --- */}
      {view === 'create' && (
        <div className="glass-panel p-4 max-w-lg mx-auto">
          <div className="mb-4">
            <h3 className="text-bright fw-bold mb-1"><i className="bi bi-plus-square-fill text-info me-2"></i>Create Custom Laboratory Experiment</h3>
            <p className="text-muted small">Design a customized laboratory sheet with interactive steps, safety aggregates, and a calculation analysis template.</p>
          </div>

          <form onSubmit={handleFormSubmit}>
            {formError && (
              <div className="alert alert-danger py-2 px-3 small border-danger border-opacity-20 bg-danger bg-opacity-10 text-danger mb-3">
                <i className="bi bi-exclamation-octagon-fill me-2"></i>{formError}
              </div>
            )}
            
            {formSuccess && (
              <div className="alert alert-success py-2 px-3 small border-success border-opacity-20 bg-success bg-opacity-10 text-success mb-3">
                <i className="bi bi-check-circle-fill me-2"></i>{formSuccess}
              </div>
            )}

            {/* Title, Category & Description */}
            <div className="mb-3">
              <label className="form-label">Experiment Title</label>
              <input
                type="text"
                className="form-control"
                value={newExp.title}
                onChange={(e) => setNewExp({ ...newExp, title: e.target.value })}
                placeholder="e.g. Acid-Base Titration of Citric Acid"
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Experiment Category</label>
              <select
                className="form-select"
                value={newExp.category}
                onChange={(e) => setNewExp({ ...newExp, category: e.target.value })}
              >
                <option value="Qualitative Analysis">Qualitative Analysis</option>
                <option value="Quantitative Analysis">Quantitative Analysis</option>
                <option value="Synthesis Experiments">Synthesis Experiments</option>
                <option value="Reaction-Based Experiments">Reaction-Based Experiments</option>
                <option value="Electrochemistry Experiments">Electrochemistry Experiments</option>
              </select>
            </div>

            <div className="mb-3">
              <label className="form-label">Objective Description</label>
              <textarea
                className="form-control"
                rows="2"
                value={newExp.description}
                onChange={(e) => setNewExp({ ...newExp, description: e.target.value })}
                placeholder="Describe the objective of this laboratory analysis..."
              />
            </div>

            {/* Reactants and Products */}
            <div className="row g-2 mb-3">
              <div className="col-12 col-md-6">
                <label className="form-label d-flex justify-content-between">
                  <span>Reactant Formulas</span>
                  <span className="text-info small cursor-pointer" onClick={() => { setActiveSelectType('reactants'); setChemQuery(' ') }} style={{ cursor: 'pointer' }}>
                    <i className="bi bi-search me-1"></i>Search DB
                  </span>
                </label>
                <div className="d-flex flex-wrap gap-1 border border-secondary border-opacity-20 p-2 rounded min-vh-5 bg-dark bg-opacity-20">
                  {newExp.reactants.length === 0 && <span className="text-muted small">No reactants selected</span>}
                  {newExp.reactants.map(f => (
                    <span key={f} className="badge bg-secondary d-flex align-items-center gap-1 font-monospace">
                      {formatFormula(f)}
                      <i className="bi bi-x cursor-pointer" onClick={() => handleRemoveFormula('reactants', f)} style={{ cursor: 'pointer' }}></i>
                    </span>
                  ))}
                </div>
              </div>

              <div className="col-12 col-md-6">
                <label className="form-label d-flex justify-content-between">
                  <span>Product Formulas</span>
                  <span className="text-info small cursor-pointer" onClick={() => { setActiveSelectType('products'); setChemQuery(' ') }} style={{ cursor: 'pointer' }}>
                    <i className="bi bi-search me-1"></i>Search DB
                  </span>
                </label>
                <div className="d-flex flex-wrap gap-1 border border-secondary border-opacity-20 p-2 rounded min-vh-5 bg-dark bg-opacity-20">
                  {newExp.products.length === 0 && <span className="text-muted small">No products selected</span>}
                  {newExp.products.map(f => (
                    <span key={f} className="badge bg-secondary d-flex align-items-center gap-1 font-monospace">
                      {formatFormula(f)}
                      <i className="bi bi-x cursor-pointer" onClick={() => handleRemoveFormula('products', f)} style={{ cursor: 'pointer' }}></i>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Autocomplete dropdown */}
            {chemQuery && (
              <div className="p-3 mb-3 bg-dark border border-info border-opacity-25 rounded-3 fade-in-element">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small text-info text-capitalize">Choose Chemical for {activeSelectType}</span>
                  <button type="button" className="btn btn-sm btn-outline-secondary border-0 p-1 lh-1" onClick={() => { setChemQuery(''); setChemSuggestions([]) }}>
                    <i className="bi bi-x-lg"></i>
                  </button>
                </div>
                <input
                  type="text"
                  className="form-control form-control-sm mb-2"
                  placeholder="Type reactant name or formula (e.g. HCl)..."
                  value={chemQuery === ' ' ? '' : chemQuery}
                  onChange={(e) => setChemQuery(e.target.value || ' ')}
                  autoFocus
                />
                
                <div className="d-flex flex-column gap-1 overflow-auto max-vh-25">
                  {chemSuggestions.length === 0 && chemQuery.trim() && <span className="text-muted small">No results in database. Press enter or add anyway.</span>}
                  {chemSuggestions.map(chem => (
                    <button
                      key={chem._id}
                      type="button"
                      onClick={() => handleSelectAutocomplete(chem)}
                      className="btn btn-sm btn-glass-secondary text-start font-monospace py-2"
                    >
                      <strong>{formatFormula(chem.formula)}</strong> - {chem.name} ({chem.physicalState})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Analysis Type */}
            <div className="mb-4">
              <label className="form-label">Calculation Analysis Template</label>
              <select
                className="form-select"
                value={newExp.analysisType}
                onChange={(e) => setNewExp({ ...newExp, analysisType: e.target.value })}
              >
                <option value="custom">No Calculator (General Observations Only)</option>
                <option value="titration">Acid-Base Titration (Neutralization Ma*Va = Mb*Vb)</option>
                <option value="yield">Stoichiometric Yield Calculator (Percent Yield %)</option>
                <option value="gravimetric">Gravimetric Analysis (Mass Loss or Precipitation)</option>
              </select>
            </div>

            {/* Dynamic steps entry */}
            <div className="mb-3">
              <label className="form-label d-flex justify-content-between align-items-center">
                <span>Procedure Steps</span>
                <button type="button" onClick={handleAddStepField} className="btn btn-sm btn-outline-info border-0 py-0 px-2">
                  <i className="bi bi-plus-lg me-1"></i>Add Step
                </button>
              </label>
              
              <div className="d-flex flex-column gap-2">
                {newExp.steps.map((step, idx) => (
                  <div key={idx} className="d-flex gap-2">
                    <span className="badge bg-dark align-self-center">Step {idx + 1}</span>
                    <input
                      type="text"
                      className="form-control"
                      value={step}
                      onChange={(e) => handleStepValueChange(idx, e.target.value)}
                      placeholder="Write details for this instruction..."
                      required
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveStepField(idx)}
                      disabled={newExp.steps.length === 1}
                      className="btn btn-outline-danger btn-sm px-2"
                    >
                      <i className="bi bi-dash-circle"></i>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Dynamic precautions entry */}
            <div className="mb-4">
              <label className="form-label d-flex justify-content-between align-items-center">
                <span>Precautionary / Safety Rules</span>
                <button type="button" onClick={handleAddPrecautionField} className="btn btn-sm btn-outline-info border-0 py-0 px-2">
                  <i className="bi bi-plus-lg me-1"></i>Add Precaution
                </button>
              </label>
              
              <div className="d-flex flex-column gap-2">
                {newExp.precautions.map((prec, idx) => (
                  <div key={idx} className="d-flex gap-2">
                    <span className="badge bg-dark align-self-center"># {idx + 1}</span>
                    <input
                      type="text"
                      className="form-control"
                      value={prec}
                      onChange={(e) => handlePrecautionValueChange(idx, e.target.value)}
                      placeholder="Safety warning or handling precaution..."
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePrecautionField(idx)}
                      disabled={newExp.precautions.length === 1}
                      className="btn btn-outline-danger btn-sm px-2"
                    >
                      <i className="bi bi-dash-circle"></i>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="d-flex gap-3 mt-4 border-top border-secondary border-opacity-10 pt-3">
              <button type="button" onClick={() => setView('library')} className="btn btn-glass-secondary w-50">
                Cancel
              </button>
              <button type="submit" className="btn btn-glow-primary w-50">
                <i className="bi bi-save me-1"></i>Create Experiment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
