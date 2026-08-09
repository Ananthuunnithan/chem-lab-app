import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { formatFormula } from './ChemicalDatabase.jsx'

export default function Calculators({ calculatorPreset, setCalculatorPreset }) {
  const [activeCalc, setActiveCalc] = useState('molarity') // 'molarity', 'dilution', 'mass'

  // --- 1. MOLARITY CALCULATOR STATE ---
  const [molarityInputs, setMolarityInputs] = useState({
    mass: '',
    massUnit: 'g', // 'g', 'mg'
    molarMass: '',
    volume: '',
    volumeUnit: 'mL' // 'mL', 'L'
  })
  const [molarityResult, setMolarityResult] = useState(null)

  // --- 2. DILUTION CALCULATOR STATE ---
  const [dilutionInputs, setDilutionInputs] = useState({
    solveFor: 'v1', // 'c1', 'v1', 'c2', 'v2'
    c1: '',
    c1Unit: 'M', // 'M', 'mM'
    v1: '',
    v1Unit: 'mL', // 'mL', 'L', 'uL'
    c2: '',
    c2Unit: 'M', // 'M', 'mM'
    v2: '',
    v2Unit: 'mL' // 'mL', 'L', 'uL'
  })
  const [dilutionResult, setDilutionResult] = useState(null)

  // --- 3. MASS REQUIRED CALCULATOR STATE ---
  const [massInputs, setMassInputs] = useState({
    molarity: '',
    molarityUnit: 'M', // 'M', 'mM'
    molarMass: '',
    volume: '',
    volumeUnit: 'mL' // 'mL', 'L'
  })
  const [massResult, setMassResult] = useState(null)

  // --- DATABASE LOOKUP STATES ---
  const [molaritySearch, setMolaritySearch] = useState('')
  const [molaritySuggestions, setMolaritySuggestions] = useState([])
  const [molarityActiveLabel, setMolarityActiveLabel] = useState('')

  const [massSearch, setMassSearch] = useState('')
  const [massSuggestions, setMassSuggestions] = useState([])
  const [massActiveLabel, setMassActiveLabel] = useState('')

  // Fetch suggestions for molarity calculator
  useEffect(() => {
    if (!molaritySearch.trim()) {
      setMolaritySuggestions([])
      return
    }

    const fetchSuggestions = async () => {
      try {
        const response = await axios.get(`/api/chemicals?q=${molaritySearch}`)
        setMolaritySuggestions(response.data)
      } catch (err) {
        console.error('Error fetching search suggestions:', err)
      }
    }

    const delayDebounce = setTimeout(() => {
      fetchSuggestions()
    }, 250)

    return () => clearTimeout(delayDebounce)
  }, [molaritySearch])

  // Fetch suggestions for mass calculator
  useEffect(() => {
    if (!massSearch.trim()) {
      setMassSuggestions([])
      return
    }

    const fetchSuggestions = async () => {
      try {
        const response = await axios.get(`/api/chemicals?q=${massSearch}`)
        setMassSuggestions(response.data)
      } catch (err) {
        console.error('Error fetching search suggestions:', err)
      }
    }

    const delayDebounce = setTimeout(() => {
      fetchSuggestions()
    }, 250)

    return () => clearTimeout(delayDebounce)
  }, [massSearch])

  // Sync preset if selected from Chemical Database
  useEffect(() => {
    if (calculatorPreset) {
      // Auto-fill molarity calculator's molar mass
      setMolarityInputs(prev => ({ ...prev, molarMass: calculatorPreset.molarMass }))
      setMolarityActiveLabel(`${calculatorPreset.name} (${calculatorPreset.formula})`)
      
      // Auto-fill mass required calculator's molar mass
      setMassInputs(prev => ({ ...prev, molarMass: calculatorPreset.molarMass }))
      setMassActiveLabel(`${calculatorPreset.name} (${calculatorPreset.formula})`)
      
      // Clear results since inputs changed
      setMolarityResult(null)
      setMassResult(null)
    }
  }, [calculatorPreset])

  // --- HANDLERS & CALCULATIONS ---

  const handleMolarityCalc = (e) => {
    e.preventDefault()
    const { mass, massUnit, molarMass, volume, volumeUnit } = molarityInputs
    
    const m = parseFloat(mass)
    const mw = parseFloat(molarMass)
    const v = parseFloat(volume)

    if (isNaN(m) || m <= 0 || isNaN(mw) || mw <= 0 || isNaN(v) || v <= 0) {
      alert('Please enter positive numerical values for all fields.')
      return
    }

    // Step-by-step conversions
    const massInG = massUnit === 'mg' ? m / 1000 : m
    const moles = massInG / mw
    const volInL = volumeUnit === 'mL' ? v / 1000 : v
    const molarity = moles / volInL

    setMolarityResult({
      valueM: molarity,
      valueMM: molarity * 1000,
      steps: [
        `Convert Mass to Grams: ${m} ${massUnit} = ${massInG.toFixed(5)} g`,
        `Calculate Moles of Solute: Moles = Mass / Molar Mass = ${massInG.toFixed(5)} g / ${mw} g/mol = ${moles.toFixed(5)} mol`,
        `Convert Volume to Liters: ${v} ${volumeUnit} = ${volInL.toFixed(5)} L`,
        `Compute Molarity: Molarity = Moles / Volume = ${moles.toFixed(5)} mol / ${volInL.toFixed(5)} L = ${molarity.toFixed(5)} M (mol/L)`
      ]
    })
  }

  const handleDilutionCalc = (e) => {
    e.preventDefault()
    const { solveFor, c1, c1Unit, v1, v1Unit, c2, c2Unit, v2, v2Unit } = dilutionInputs

    // Concentration units multiplier to Molar
    const toM = (val, unit) => unit === 'mM' ? parseFloat(val) / 1000 : parseFloat(val)
    const fromM = (val, unit) => unit === 'mM' ? val * 1000 : val

    // Volume units multiplier to Liters
    const toL = (val, unit) => {
      const vFloat = parseFloat(val)
      if (unit === 'mL') return vFloat / 1000
      if (unit === 'uL') return vFloat / 1000000
      return vFloat
    }
    const fromL = (val, unit) => {
      if (unit === 'mL') return val * 1000
      if (unit === 'uL') return val * 1000000
      return val
    }

    let result = 0
    let stepDescription = []

    if (solveFor === 'c1') {
      const v1L = toL(v1, v1Unit)
      const c2M = toM(c2, c2Unit)
      const v2L = toL(v2, v2Unit)
      if (isNaN(v1L) || v1L <= 0 || isNaN(c2M) || c2M <= 0 || isNaN(v2L) || v2L <= 0) {
        alert('Please fill out all other fields with positive values.')
        return
      }
      const c1M = (c2M * v2L) / v1L
      result = fromM(c1M, c1Unit)
      stepDescription = [
        `Convert inputs to standard units: V₁ = ${v1L.toFixed(6)} L, C₂ = ${c2M.toFixed(6)} M, V₂ = ${v2L.toFixed(6)} L`,
        `Apply Dilution Formula: C₁ = (C₂ × V₂) / V₁`,
        `Compute: C₁ = (${c2M.toFixed(6)} M × ${v2L.toFixed(6)} L) / ${v1L.toFixed(6)} L = ${c1M.toFixed(6)} M`,
        `Convert output back to ${c1Unit}: C₁ = ${result.toFixed(4)} ${c1Unit}`
      ]
    } else if (solveFor === 'v1') {
      const c1M = toM(c1, c1Unit)
      const c2M = toM(c2, c2Unit)
      const v2L = toL(v2, v2Unit)
      if (isNaN(c1M) || c1M <= 0 || isNaN(c2M) || c2M <= 0 || isNaN(v2L) || v2L <= 0) {
        alert('Please fill out all other fields with positive values.')
        return
      }
      if (c1M < c2M) {
        alert('Warning: Stock solution concentration (C1) must be greater than target concentration (C2).')
        return
      }
      const v1L = (c2M * v2L) / c1M
      result = fromL(v1L, v1Unit)
      stepDescription = [
        `Convert inputs to standard units: C₁ = ${c1M.toFixed(6)} M, C₂ = ${c2M.toFixed(6)} M, V₂ = ${v2L.toFixed(6)} L`,
        `Apply Dilution Formula: V₁ = (C₂ × V₂) / C₁`,
        `Compute: V₁ = (${c2M.toFixed(6)} M × ${v2L.toFixed(6)} L) / ${c1M.toFixed(6)} M = ${v1L.toFixed(6)} L`,
        `Convert output back to ${v1Unit}: V₁ = ${result.toFixed(4)} ${v1Unit}`
      ]
    } else if (solveFor === 'c2') {
      const c1M = toM(c1, c1Unit)
      const v1L = toL(v1, v1Unit)
      const v2L = toL(v2, v2Unit)
      if (isNaN(c1M) || c1M <= 0 || isNaN(v1L) || v1L <= 0 || isNaN(v2L) || v2L <= 0) {
        alert('Please fill out all other fields with positive values.')
        return
      }
      if (v2L < v1L) {
        alert('Warning: Final volume (V2) should generally be greater than stock volume (V1) for dilution.')
      }
      const c2M = (c1M * v1L) / v2L
      result = fromM(c2M, c2Unit)
      stepDescription = [
        `Convert inputs to standard units: C₁ = ${c1M.toFixed(6)} M, V₁ = ${v1L.toFixed(6)} L, V₂ = ${v2L.toFixed(6)} L`,
        `Apply Dilution Formula: C₂ = (C₁ × V₁) / V₂`,
        `Compute: C₂ = (${c1M.toFixed(6)} M × ${v1L.toFixed(6)} L) / ${v2L.toFixed(6)} L = ${c2M.toFixed(6)} M`,
        `Convert output back to ${c2Unit}: C₂ = ${result.toFixed(4)} ${c2Unit}`
      ]
    } else if (solveFor === 'v2') {
      const c1M = toM(c1, c1Unit)
      const v1L = toL(v1, v1Unit)
      const c2M = toM(c2, c2Unit)
      if (isNaN(c1M) || c1M <= 0 || isNaN(v1L) || v1L <= 0 || isNaN(c2M) || c2M <= 0) {
        alert('Please fill out all other fields with positive values.')
        return
      }
      const v2L = (c1M * v1L) / c2M
      result = fromL(v2L, v2Unit)
      stepDescription = [
        `Convert inputs to standard units: C₁ = ${c1M.toFixed(6)} M, V₁ = ${v1L.toFixed(6)} L, C₂ = ${c2M.toFixed(6)} M`,
        `Apply Dilution Formula: V₂ = (C₁ × V₁) / C₂`,
        `Compute: V₂ = (${c1M.toFixed(6)} M × ${v1L.toFixed(6)} L) / ${c2M.toFixed(6)} M = ${v2L.toFixed(6)} L`,
        `Convert output back to ${v2Unit}: V₂ = ${result.toFixed(4)} ${v2Unit}`
      ]
    }

    setDilutionResult({
      solvedValue: result,
      solvedUnit: solveFor === 'c1' ? c1Unit : solveFor === 'v1' ? v1Unit : solveFor === 'c2' ? c2Unit : v2Unit,
      steps: stepDescription
    })
  }

  const handleMassCalc = (e) => {
    e.preventDefault()
    const { molarity, molarityUnit, molarMass, volume, volumeUnit } = massInputs

    const m = parseFloat(molarity)
    const mw = parseFloat(molarMass)
    const v = parseFloat(volume)

    if (isNaN(m) || m <= 0 || isNaN(mw) || mw <= 0 || isNaN(v) || v <= 0) {
      alert('Please enter positive numerical values for all fields.')
      return
    }

    // Step-by-step conversions
    const molInM = molarityUnit === 'mM' ? m / 1000 : m
    const volInL = volumeUnit === 'mL' ? v / 1000 : v
    const massReq = molInM * volInL * mw

    setMassResult({
      valueG: massReq,
      valueMg: massReq * 1000,
      steps: [
        `Convert Molarity to M: ${m} ${molarityUnit} = ${molInM.toFixed(5)} M`,
        `Convert Volume to Liters: ${v} ${volumeUnit} = ${volInL.toFixed(5)} L`,
        `Apply formula: Mass = Molarity × Volume × Molar Mass`,
        `Compute Mass: Mass = ${molInM.toFixed(5)} M × ${volInL.toFixed(5)} L × ${mw} g/mol = ${massReq.toFixed(4)} g`
      ]
    })
  }

  return (
    <div className="fade-in-element">
      {/* Chemical Preset Banner */}
      {calculatorPreset && (
        <div className="glass-panel p-3 mb-4 border-info border-opacity-20 d-flex justify-content-between align-items-center bg-info bg-opacity-5">
          <div>
            <span className="badge badge-info-custom me-2">Preset Locked</span>
            <span className="text-muted small">Active Chemical:</span>{' '}
            <strong className="text-bright">{calculatorPreset.name}</strong>{' '}
            <span className="text-info fw-semibold">({formatFormula(calculatorPreset.formula)})</span>{' '}
            <span className="text-muted">| Molar Mass:</span>{' '}
            <strong className="text-bright">{calculatorPreset.molarMass} g/mol</strong>
          </div>
          <button 
            onClick={() => {
              setCalculatorPreset(null)
              setMolarityActiveLabel('')
              setMassActiveLabel('')
            }} 
            className="btn btn-sm btn-outline-danger py-1"
          >
            Clear Preset
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="glass-panel p-2 mb-4 d-flex justify-content-center gap-2">
        <button 
          onClick={() => { setActiveCalc('molarity') }} 
          className={`btn flex-grow-1 ${activeCalc === 'molarity' ? 'btn-glow-primary' : 'btn-glass-secondary'}`}
        >
          Molarity Calculator
        </button>
        <button 
          onClick={() => { setActiveCalc('dilution') }} 
          className={`btn flex-grow-1 ${activeCalc === 'dilution' ? 'btn-glow-primary' : 'btn-glass-secondary'}`}
        >
          Dilution Calculator (C₁V₁ = C₂V₂)
        </button>
        <button 
          onClick={() => { setActiveCalc('mass') }} 
          className={`btn flex-grow-1 ${activeCalc === 'mass' ? 'btn-glow-primary' : 'btn-glass-secondary'}`}
        >
          Mass Required Calculator
        </button>
      </div>

      {/* Calculator Body */}
      <div className="row g-4">
        {/* Input Panel */}
        <div className="col-12 col-lg-6">
          <div className="glass-panel p-4 h-100">
            {/* MOLARITY INPUTS */}
            {activeCalc === 'molarity' && (
              <form onSubmit={handleMolarityCalc}>
                <h5 className="text-bright mb-3">Calculate Solution Molarity</h5>
                <div className="alert alert-dark bg-white bg-opacity-5 border-secondary border-opacity-10 py-2 mb-4 fs-7 text-muted">
                  <span className="text-info fw-semibold">Formula:</span> Molarity (M) = Moles of Solute / Volume (L)
                </div>

                <div className="row g-3">
                  <div className="col-8">
                    <label className="form-label mb-1">Mass of Solute *</label>
                    <input 
                      type="number" 
                      step="0.0001" 
                      className="form-control"
                      placeholder="e.g. 5.84"
                      value={molarityInputs.mass}
                      onChange={(e) => setMolarityInputs(prev => ({ ...prev, mass: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label mb-1">Unit</label>
                    <select 
                      className="form-select"
                      value={molarityInputs.massUnit}
                      onChange={(e) => setMolarityInputs(prev => ({ ...prev, massUnit: e.target.value }))}
                    >
                      <option value="g">grams (g)</option>
                      <option value="mg">milligrams (mg)</option>
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label mb-1">Molar Mass (MW) *</label>
                    <div className="input-group">
                      <input 
                        type="number" 
                        step="0.001" 
                        className="form-control"
                        placeholder="g/mol"
                        value={molarityInputs.molarMass}
                        onChange={(e) => {
                          setMolarityInputs(prev => ({ ...prev, molarMass: e.target.value }))
                          setMolarityActiveLabel('')
                        }}
                        required
                      />
                      <span className="input-group-text bg-transparent border-secondary border-opacity-25 text-muted">g/mol</span>
                    </div>
                    {/* Database Search Input Group */}
                    <div className="position-relative mt-2">
                      <div className="input-group input-group-sm">
                        <span className="input-group-text bg-transparent border-secondary border-opacity-25 text-muted">
                          <i className="bi bi-search small"></i>
                        </span>
                        <input
                          type="text"
                          className="form-control form-control-sm text-info bg-transparent border-secondary border-opacity-25"
                          placeholder="Search database to autofill molar mass..."
                          value={molaritySearch}
                          onChange={(e) => setMolaritySearch(e.target.value)}
                        />
                        {molaritySearch && (
                          <button 
                            type="button" 
                            className="btn btn-outline-secondary border-opacity-25 btn-sm" 
                            onClick={() => setMolaritySearch('')}
                          >
                            <i className="bi bi-x"></i>
                          </button>
                        )}
                      </div>
                      
                      {/* Suggestions list */}
                      {molaritySuggestions.length > 0 && (
                        <div className="position-absolute w-100 mt-1 glass-panel border-info border-opacity-20 shadow-lg p-0 overflow-y-auto" style={{ zIndex: 100, maxHeight: '200px' }}>
                          <div className="list-group list-group-flush bg-transparent">
                            {molaritySuggestions.map((chem) => (
                              <button
                                key={chem._id}
                                type="button"
                                className="list-group-item list-group-item-action bg-dark bg-opacity-75 border-secondary border-opacity-10 text-start py-2 text-bright small d-flex justify-content-between align-items-center"
                                onClick={() => {
                                  setMolarityInputs(prev => ({ ...prev, molarMass: chem.molarMass }))
                                  setMolarityActiveLabel(`${chem.name} (${chem.formula})`)
                                  setMolaritySearch('')
                                  setMolaritySuggestions([])
                                }}
                              >
                                <span>
                                  <strong className="text-info font-monospace me-2">{formatFormula(chem.formula)}</strong>
                                  <span className="text-muted">{chem.name}</span>
                                </span>
                                <span className="badge badge-info-custom">{chem.molarMass} g/mol</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Active selected label banner */}
                      {molarityActiveLabel && (
                        <div className="d-flex align-items-center justify-content-between mt-1.5 fs-7 text-info bg-info bg-opacity-5 p-1 px-2 rounded-2 border border-info border-opacity-10">
                          <span>
                            <i className="bi bi-tag-fill me-1"></i>
                            Selected: <strong>{molarityActiveLabel}</strong>
                          </span>
                          <button 
                            type="button" 
                            className="btn btn-link p-0 text-danger border-0 small ms-2"
                            style={{ textDecoration: 'none' }}
                            onClick={() => setMolarityActiveLabel('')}
                          >
                            <i className="bi bi-x-circle-fill"></i>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="col-8">
                    <label className="form-label mb-1">Volume of Solution *</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      className="form-control"
                      placeholder="e.g. 250"
                      value={molarityInputs.volume}
                      onChange={(e) => setMolarityInputs(prev => ({ ...prev, volume: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label mb-1">Unit</label>
                    <select 
                      className="form-select"
                      value={molarityInputs.volumeUnit}
                      onChange={(e) => setMolarityInputs(prev => ({ ...prev, volumeUnit: e.target.value }))}
                    >
                      <option value="mL">milliliters (mL)</option>
                      <option value="L">liters (L)</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn btn-glow-primary w-100 mt-4">
                  Calculate Molarity
                </button>
              </form>
            )}

            {/* DILUTION INPUTS */}
            {activeCalc === 'dilution' && (
              <form onSubmit={handleDilutionCalc}>
                <h5 className="text-bright mb-3">Dilution Solver (C₁V₁ = C₂V₂)</h5>
                
                <div className="mb-4">
                  <label className="form-label mb-1 text-info fw-semibold">Solve For:</label>
                  <select 
                    className="form-select border-info border-opacity-50"
                    value={dilutionInputs.solveFor}
                    onChange={(e) => {
                      setDilutionInputs(prev => ({ ...prev, solveFor: e.target.value }))
                      setDilutionResult(null)
                    }}
                  >
                    <option value="v1">Stock Volume needed (V₁) - Most Common</option>
                    <option value="c1">Stock Concentration needed (C₁)</option>
                    <option value="c2">Final Concentration (C₂)</option>
                    <option value="v2">Final Volume (V₂)</option>
                  </select>
                </div>

                <div className="row g-3">
                  {/* C1 */}
                  {dilutionInputs.solveFor !== 'c1' && (
                    <div className="col-6">
                      <label className="form-label mb-1">Stock Concentration (C₁)</label>
                      <div className="input-group">
                        <input 
                          type="number" 
                          step="0.0001" 
                          className="form-control" 
                          required
                          value={dilutionInputs.c1}
                          onChange={(e) => setDilutionInputs(prev => ({ ...prev, c1: e.target.value }))}
                        />
                        <select 
                          className="form-select flex-grow-0" style={{ width: '70px' }}
                          value={dilutionInputs.c1Unit}
                          onChange={(e) => setDilutionInputs(prev => ({ ...prev, c1Unit: e.target.value }))}
                        >
                          <option value="M">M</option>
                          <option value="mM">mM</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* V1 */}
                  {dilutionInputs.solveFor !== 'v1' && (
                    <div className="col-6">
                      <label className="form-label mb-1">Stock Volume (V₁)</label>
                      <div className="input-group">
                        <input 
                          type="number" 
                          step="0.0001" 
                          className="form-control" 
                          required
                          value={dilutionInputs.v1}
                          onChange={(e) => setDilutionInputs(prev => ({ ...prev, v1: e.target.value }))}
                        />
                        <select 
                          className="form-select flex-grow-0" style={{ width: '80px' }}
                          value={dilutionInputs.v1Unit}
                          onChange={(e) => setDilutionInputs(prev => ({ ...prev, v1Unit: e.target.value }))}
                        >
                          <option value="mL">mL</option>
                          <option value="L">L</option>
                          <option value="uL">µL</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* C2 */}
                  {dilutionInputs.solveFor !== 'c2' && (
                    <div className="col-6">
                      <label className="form-label mb-1">Target Concentration (C₂)</label>
                      <div className="input-group">
                        <input 
                          type="number" 
                          step="0.0001" 
                          className="form-control" 
                          required
                          value={dilutionInputs.c2}
                          onChange={(e) => setDilutionInputs(prev => ({ ...prev, c2: e.target.value }))}
                        />
                        <select 
                          className="form-select flex-grow-0" style={{ width: '70px' }}
                          value={dilutionInputs.c2Unit}
                          onChange={(e) => setDilutionInputs(prev => ({ ...prev, c2Unit: e.target.value }))}
                        >
                          <option value="M">M</option>
                          <option value="mM">mM</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* V2 */}
                  {dilutionInputs.solveFor !== 'v2' && (
                    <div className="col-6">
                      <label className="form-label mb-1">Target Volume (V₂)</label>
                      <div className="input-group">
                        <input 
                          type="number" 
                          step="0.0001" 
                          className="form-control" 
                          required
                          value={dilutionInputs.v2}
                          onChange={(e) => setDilutionInputs(prev => ({ ...prev, v2: e.target.value }))}
                        />
                        <select 
                          className="form-select flex-grow-0" style={{ width: '80px' }}
                          value={dilutionInputs.v2Unit}
                          onChange={(e) => setDilutionInputs(prev => ({ ...prev, v2Unit: e.target.value }))}
                        >
                          <option value="mL">mL</option>
                          <option value="L">L</option>
                          <option value="uL">µL</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 p-2 rounded-3 bg-white bg-opacity-5 text-center fs-7 text-muted border border-secondary border-opacity-10">
                  Solving for <strong className="text-info">{dilutionInputs.solveFor.toUpperCase()}</strong>: 
                  {dilutionInputs.solveFor === 'v1' && ' V₁ = (C₂ × V₂) / C₁'}
                  {dilutionInputs.solveFor === 'c1' && ' C₁ = (C₂ × V₂) / V₁'}
                  {dilutionInputs.solveFor === 'c2' && ' C₂ = (C₁ × V₁) / V₂'}
                  {dilutionInputs.solveFor === 'v2' && ' V₂ = (C₁ × V₁) / C₂'}
                </div>

                <button type="submit" className="btn btn-glow-primary w-100 mt-4">
                  Solve Dilution
                </button>
              </form>
            )}

            {/* MASS REQUIRED INPUTS */}
            {activeCalc === 'mass' && (
              <form onSubmit={handleMassCalc}>
                <h5 className="text-bright mb-3">Calculate Mass of Solute Required</h5>
                <div className="alert alert-dark bg-white bg-opacity-5 border-secondary border-opacity-10 py-2 mb-4 fs-7 text-muted">
                  <span className="text-info fw-semibold">Formula:</span> Mass (g) = Molarity (M) × Volume (L) × Molar Mass (g/mol)
                </div>

                <div className="row g-3">
                  <div className="col-8">
                    <label className="form-label mb-1">Target Molarity *</label>
                    <input 
                      type="number" 
                      step="0.0001" 
                      className="form-control"
                      placeholder="e.g. 0.5"
                      value={massInputs.molarity}
                      onChange={(e) => setMassInputs(prev => ({ ...prev, molarity: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label mb-1">Unit</label>
                    <select 
                      className="form-select"
                      value={massInputs.molarityUnit}
                      onChange={(e) => setMassInputs(prev => ({ ...prev, molarityUnit: e.target.value }))}
                    >
                      <option value="M">Molar (M)</option>
                      <option value="mM">millimolar (mM)</option>
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label mb-1">Molar Mass (MW) *</label>
                    <div className="input-group">
                      <input 
                        type="number" 
                        step="0.001" 
                        className="form-control"
                        placeholder="g/mol"
                        value={massInputs.molarMass}
                        onChange={(e) => {
                          setMassInputs(prev => ({ ...prev, molarMass: e.target.value }))
                          setMassActiveLabel('')
                        }}
                        required
                      />
                      <span className="input-group-text bg-transparent border-secondary border-opacity-25 text-muted">g/mol</span>
                    </div>
                    {/* Database Search Input Group */}
                    <div className="position-relative mt-2">
                      <div className="input-group input-group-sm">
                        <span className="input-group-text bg-transparent border-secondary border-opacity-25 text-muted">
                          <i className="bi bi-search small"></i>
                        </span>
                        <input
                          type="text"
                          className="form-control form-control-sm text-info bg-transparent border-secondary border-opacity-25"
                          placeholder="Search database to autofill molar mass..."
                          value={massSearch}
                          onChange={(e) => setMassSearch(e.target.value)}
                        />
                        {massSearch && (
                          <button 
                            type="button" 
                            className="btn btn-outline-secondary border-opacity-25 btn-sm" 
                            onClick={() => setMassSearch('')}
                          >
                            <i className="bi bi-x"></i>
                          </button>
                        )}
                      </div>
                      
                      {/* Suggestions list */}
                      {massSuggestions.length > 0 && (
                        <div className="position-absolute w-100 mt-1 glass-panel border-info border-opacity-20 shadow-lg p-0 overflow-y-auto" style={{ zIndex: 100, maxHeight: '200px' }}>
                          <div className="list-group list-group-flush bg-transparent">
                            {massSuggestions.map((chem) => (
                              <button
                                key={chem._id}
                                type="button"
                                className="list-group-item list-group-item-action bg-dark bg-opacity-75 border-secondary border-opacity-10 text-start py-2 text-bright small d-flex justify-content-between align-items-center"
                                onClick={() => {
                                  setMassInputs(prev => ({ ...prev, molarMass: chem.molarMass }))
                                  setMassActiveLabel(`${chem.name} (${chem.formula})`)
                                  setMassSearch('')
                                  setMassSuggestions([])
                                }}
                              >
                                <span>
                                  <strong className="text-info font-monospace me-2">{formatFormula(chem.formula)}</strong>
                                  <span className="text-muted">{chem.name}</span>
                                </span>
                                <span className="badge badge-info-custom">{chem.molarMass} g/mol</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Active selected label banner */}
                      {massActiveLabel && (
                        <div className="d-flex align-items-center justify-content-between mt-1.5 fs-7 text-info bg-info bg-opacity-5 p-1 px-2 rounded-2 border border-info border-opacity-10">
                          <span>
                            <i className="bi bi-tag-fill me-1"></i>
                            Selected: <strong>{massActiveLabel}</strong>
                          </span>
                          <button 
                            type="button" 
                            className="btn btn-link p-0 text-danger border-0 small ms-2"
                            style={{ textDecoration: 'none' }}
                            onClick={() => setMassActiveLabel('')}
                          >
                            <i className="bi bi-x-circle-fill"></i>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="col-8">
                    <label className="form-label mb-1">Desired Volume *</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      className="form-control"
                      placeholder="e.g. 500"
                      value={massInputs.volume}
                      onChange={(e) => setMassInputs(prev => ({ ...prev, volume: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label mb-1">Unit</label>
                    <select 
                      className="form-select"
                      value={massInputs.volumeUnit}
                      onChange={(e) => setMassInputs(prev => ({ ...prev, volumeUnit: e.target.value }))}
                    >
                      <option value="mL">milliliters (mL)</option>
                      <option value="L">liters (L)</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn btn-glow-primary w-100 mt-4">
                  Calculate Mass Required
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Results Panel */}
        <div className="col-12 col-lg-6">
          <div className="glass-panel p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <h5 className="text-bright border-bottom border-secondary border-opacity-25 pb-2 mb-3">
                Computation Results
              </h5>

              {/* MOLARITY RESULT */}
              {activeCalc === 'molarity' && molarityResult && (
                <div>
                  <div className="text-center py-4 bg-white bg-opacity-5 rounded-3 mb-4 border border-secondary border-opacity-10">
                    <span className="text-muted small d-block mb-1">Calculated Concentration</span>
                    <h2 className="text-info fw-bold mb-0">
                      {molarityResult.valueM.toFixed(5)} M
                    </h2>
                    <span className="text-muted small mt-1 d-block">
                      {molarityResult.valueMM.toFixed(2)} mM (millimolar)
                    </span>
                  </div>

                  <h6 className="text-bright fw-semibold mb-2">Step-by-Step Calculation:</h6>
                  <ol className="text-muted small ps-3">
                    {molarityResult.steps.map((step, idx) => (
                      <li key={idx} className="mb-2">{step}</li>
                    ))}
                  </ol>
                </div>
              )}

              {/* DILUTION RESULT */}
              {activeCalc === 'dilution' && dilutionResult && (
                <div>
                  <div className="text-center py-4 bg-white bg-opacity-5 rounded-3 mb-4 border border-secondary border-opacity-10">
                    <span className="text-muted small d-block mb-1">
                      Solved Value ({dilutionInputs.solveFor.toUpperCase()})
                    </span>
                    <h2 className="text-info fw-bold mb-0">
                      {dilutionResult.solvedValue.toFixed(4)} {dilutionResult.solvedUnit}
                    </h2>
                  </div>

                  <h6 className="text-bright fw-semibold mb-2">Step-by-Step Calculation:</h6>
                  <ol className="text-muted small ps-3">
                    {dilutionResult.steps.map((step, idx) => (
                      <li key={idx} className="mb-2">{step}</li>
                    ))}
                  </ol>
                </div>
              )}

              {/* MASS RESULT */}
              {activeCalc === 'mass' && massResult && (
                <div>
                  <div className="text-center py-4 bg-white bg-opacity-5 rounded-3 mb-4 border border-secondary border-opacity-10">
                    <span className="text-muted small d-block mb-1">Solute Mass Required</span>
                    <h2 className="text-info fw-bold mb-0">
                      {massResult.valueG.toFixed(4)} g
                    </h2>
                    <span className="text-muted small mt-1 d-block">
                      {massResult.valueMg.toFixed(1)} mg (milligrams)
                    </span>
                  </div>

                  <h6 className="text-bright fw-semibold mb-2">Step-by-Step Calculation:</h6>
                  <ol className="text-muted small ps-3">
                    {massResult.steps.map((step, idx) => (
                      <li key={idx} className="mb-2">{step}</li>
                    ))}
                  </ol>
                </div>
              )}

              {/* EMPTY STATE */}
              {((activeCalc === 'molarity' && !molarityResult) ||
                (activeCalc === 'dilution' && !dilutionResult) ||
                (activeCalc === 'mass' && !massResult)) && (
                <div className="text-center py-5 text-muted">
                  <i className="bi bi-cpu fs-1 text-secondary mb-3"></i>
                  <h5>Awaiting Computation Parameters</h5>
                  <p className="small mb-0">Fill out all fields on the left and click calculate to compute chemistry values.</p>
                </div>
              )}
            </div>

            {/* Scientific tip */}
            <div className="mt-4 p-3 bg-info bg-opacity-5 rounded-3 border-start border-info border-3 text-muted small">
              <i className="bi bi-info-circle text-info me-2"></i>
              <strong>Lab Note:</strong> Always ensure you add acids to water slowly, rather than water to concentrated acids, to prevent thermal boiling and splashing hazards.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
