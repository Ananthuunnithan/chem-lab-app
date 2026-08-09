import React, { useState, useEffect } from 'react'
import axios from 'axios'

// Helper to convert standard numbers in chemical formulas into nice subscripts (e.g., H2O -> H₂O)
export function formatFormula(formula) {
  if (!formula) return ''
  const subscripts = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
    '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉'
  }
  return formula.split('').map(char => subscripts[char] || char).join('')
}

export default function ChemicalDatabase({ setActiveTab, setCalculatorPreset, theme }) {
  const [query, setQuery] = useState('')
  const [chemicals, setChemicals] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedChemical, setSelectedChemical] = useState(null)

  // PubChem Registry Search States
  const [pubchemResult, setPubchemResult] = useState(null)
  const [pubchemLoading, setPubchemLoading] = useState(false)
  const [pubchemError, setPubchemError] = useState('')

  // Clear PubChem states when search changes
  useEffect(() => {
    setPubchemResult(null)
    setPubchemError('')
  }, [query])

  // Add Custom Chemical Form States
  const [showAddForm, setShowAddForm] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    formula: '',
    molarMass: '',
    physicalState: 'Solid',
    colour: '',
    density: '',
    hazards: '',
    storage: '',
    uses: ''
  })

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setSuccessMessage('')
    try {
      const response = await axios.post('/api/chemicals', formData)
      setSuccessMessage(`Successfully added ${response.data.name}!`)
      
      // Clear query to trigger reload of everything
      setQuery('')
      const freshList = await axios.get('/api/chemicals')
      setChemicals(freshList.data)
      
      // Close form after a brief delay
      setTimeout(() => {
        setShowAddForm(false)
        setSuccessMessage('')
        setFormData({
          name: '',
          formula: '',
          molarMass: '',
          physicalState: 'Solid',
          colour: '',
          density: '',
          hazards: '',
          storage: '',
          uses: ''
        })
      }, 1500)
    } catch (err) {
      console.error(err)
      setFormError(err.response?.data?.message || 'Failed to add chemical. Please check fields.')
    }
  }

  const handlePubChemSearch = async () => {
    if (!query.trim()) return
    setPubchemLoading(true)
    setPubchemError('')
    setPubchemResult(null)
    try {
      const res = await axios.get(`/api/chemicals/pubchem?q=${encodeURIComponent(query)}`)
      setPubchemResult(res.data)
    } catch (err) {
      console.error(err)
      setPubchemError(err.response?.data?.message || 'Chemical not found in IUPAC / PubChem registry.')
    } finally {
      setPubchemLoading(false)
    }
  }

  const handleImportPubChem = async () => {
    if (!pubchemResult) return
    try {
      const response = await axios.post('/api/chemicals', {
        name: pubchemResult.name,
        formula: pubchemResult.formula,
        molarMass: pubchemResult.molarMass.toString(),
        physicalState: pubchemResult.physicalState,
        colour: pubchemResult.colour,
        density: pubchemResult.density,
        hazards: pubchemResult.hazards.join(', '),
        storage: pubchemResult.storage,
        uses: pubchemResult.uses.join(', ')
      })
      setSuccessMessage(`Successfully imported ${response.data.name} to local database!`)
      setQuery('')
      setPubchemResult(null)
      const freshList = await axios.get('/api/chemicals')
      setChemicals(freshList.data)
      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (err) {
      console.error(err)
      setFormError(err.response?.data?.message || 'Failed to import chemical to database.')
    }
  }

  // Fetch chemicals when search query changes
  useEffect(() => {
    const fetchChemicals = async () => {
      setLoading(true)
      try {
        const response = await axios.get(`/api/chemicals?q=${query}`)
        setChemicals(response.data)
      } catch (err) {
        console.error('Error fetching chemicals:', err)
      } finally {
        setLoading(false)
      }
    }

    // Small debounce to prevent firing requests on every keystroke
    const delayDebounceFn = setTimeout(() => {
      fetchChemicals()
    }, 250)

    return () => clearTimeout(delayDebounceFn)
  }, [query])

  // Get CSS badge class depending on safety hazard
  const getHazardBadgeClass = (hazard) => {
    const dangerous = ['corrosive', 'toxic', 'oxidizer', 'reactive', 'flammable solid', 'environmental hazard']
    if (dangerous.includes(hazard.toLowerCase())) {
      return 'badge-hazard text-danger'
    }
    return 'badge-success-custom text-success'
  }

  // Pre-populate calculator and navigate
  const handleUseInCalculator = (chem) => {
    setCalculatorPreset({
      name: chem.name,
      formula: chem.formula,
      molarMass: chem.molarMass
    })
    setActiveTab('calculators')
  }

  return (
    <div className="fade-in-element">
      {successMessage && (
        <div className="alert alert-success border-success border-opacity-25 bg-success bg-opacity-10 text-success p-3 rounded-3 mb-4 fade-in-element">
          <i className="bi bi-check-circle-fill me-2"></i>{successMessage}
        </div>
      )}

      {/* Search Header */}
      <div className="glass-panel p-4 mb-4">
        <div className="row align-items-center">
          <div className="col-12 col-md-6 mb-3 mb-md-0">
            <h4 className="text-bright fw-semibold mb-2">Search Chemical Inventory</h4>
            <p className="text-muted small mb-0">Search by common name (e.g. "Hydrochloric Acid") or molecular formula (e.g. "HCl").</p>
          </div>
          <div className="col-12 col-md-6 d-flex gap-2">
            <div className="input-group flex-grow-1">
              <span className="input-group-text bg-transparent border-secondary border-opacity-25 text-muted">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Type name or formula..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button className="btn btn-outline-secondary border-opacity-25" onClick={() => setQuery('')}>
                  <i className="bi bi-x"></i>
                </button>
              )}
            </div>
            <button 
              onClick={() => setShowAddForm(true)} 
              className="btn btn-glow-primary text-nowrap d-flex align-items-center"
            >
              <i className="bi bi-plus-lg me-1"></i>Add
            </button>
          </div>
        </div>
      </div>

      {/* Loading indicator */}
      {loading && (
        <div className="text-center my-5">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="text-muted mt-2 small">Searching inventory database...</p>
        </div>
      )}

      {/* Grid of Results */}
      {!loading && (
        <div className="row g-4">
          {chemicals.length > 0 ? (
            chemicals.map((chem) => (
              <div key={chem._id} className="col-12 col-md-6 col-lg-4">
                <div className="glass-panel p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    {/* Card Header: Formula & Molar Mass */}
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <span className="fs-3 fw-bold text-info">{formatFormula(chem.formula)}</span>
                      <span className="badge badge-info-custom">{chem.molarMass} g/mol</span>
                    </div>

                    <h5 className="text-bright fw-semibold mb-2">{chem.name}</h5>
                    
                    {/* Basic details */}
                    <div className="small text-muted mb-3">
                      <div><i className="bi bi-droplet me-2"></i>State: <span className="text-bright">{chem.physicalState}</span></div>
                      <div><i className="bi bi-palette me-2"></i>Colour: <span className="text-bright">{chem.colour}</span></div>
                    </div>

                    {/* Hazard tags */}
                    <div className="d-flex flex-wrap gap-1 mb-4">
                      {chem.hazards.map((h, i) => (
                        <span key={i} className={`badge rounded-pill ${getHazardBadgeClass(h)}`}>
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="d-flex gap-2">
                    <button 
                      onClick={() => setSelectedChemical(chem)} 
                      className="btn btn-sm btn-glass-secondary flex-grow-1"
                    >
                      <i className="bi bi-info-circle me-1"></i>Details
                    </button>
                    <button 
                      onClick={() => handleUseInCalculator(chem)} 
                      className="btn btn-sm btn-glow-primary px-3"
                      title="Send to Calculator"
                    >
                      <i className="bi bi-calculator"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-12">
              <div className="glass-panel p-5 text-center text-muted">
                <i className="bi bi-clipboard-x fs-1 text-secondary mb-3"></i>
                <h5 className="mb-2">No Chemicals Found in Local Inventory</h5>
                <p className="small mb-4">We couldn't find matches for "{query}" in the local library.</p>
                
                {query.trim() && !pubchemResult && !pubchemLoading && (
                  <button
                    type="button"
                    onClick={handlePubChemSearch}
                    className="btn btn-sm btn-outline-info px-4 py-2 animate-pulse"
                  >
                    <i className="bi bi-search me-2"></i>Query IUPAC & PubChem Global Registry
                  </button>
                )}
                
                {pubchemLoading && (
                  <div className="my-3">
                    <div className="spinner-border spinner-border-sm text-info me-2" role="status"></div>
                    <span className="small text-info">Searching global registry database...</span>
                  </div>
                )}
                
                {pubchemError && (
                  <div className="text-danger small mt-3">
                    <i className="bi bi-exclamation-triangle me-2"></i>{pubchemError}
                  </div>
                )}
              </div>
            </div>
          )}

          {pubchemResult && (
            <div className="col-12 mt-2">
              <div className="glass-panel p-4 border-info border-opacity-35 bg-info bg-opacity-5 rounded-3 fade-in-element shadow-lg">
                <div className="d-flex justify-content-between align-items-start mb-3 flex-wrap gap-2">
                  <div>
                    <span className="badge badge-info-custom mb-2">Global IUPAC Registry Match</span>
                    <h3 className="text-bright fw-bold mb-1">{pubchemResult.name}</h3>
                    <p className="text-muted small mb-0">IUPAC Name: <span className="text-info font-monospace">{pubchemResult.iupacName}</span></p>
                  </div>
                  <div className="text-end">
                    <span className="fs-3 fw-bold text-info d-block">{formatFormula(pubchemResult.formula)}</span>
                    <span className="badge bg-secondary">{pubchemResult.molarMass} g/mol</span>
                  </div>
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-12 col-md-3">
                    <span className="text-muted small d-block">Physical State:</span>
                    <span className="text-bright fw-semibold">{pubchemResult.physicalState}</span>
                  </div>
                  <div className="col-12 col-md-3">
                    <span className="text-muted small d-block">Color:</span>
                    <span className="text-bright fw-semibold">{pubchemResult.colour}</span>
                  </div>
                  <div className="col-12 col-md-3">
                    <span className="text-muted small d-block">Density:</span>
                    <span className="text-bright fw-semibold">{pubchemResult.density}</span>
                  </div>
                  <div className="col-12 col-md-3">
                    <span className="text-muted small d-block">PubChem CID:</span>
                    <span className="text-bright font-monospace">{pubchemResult.pubchemCID}</span>
                  </div>
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-12 col-md-6">
                    <span className="text-muted small d-block mb-1">Deducted Safety Hazards:</span>
                    <div className="d-flex flex-wrap gap-1">
                      {pubchemResult.hazards.map((h, idx) => (
                        <span key={idx} className="badge bg-danger bg-opacity-25 text-danger border border-danger border-opacity-25 rounded-pill px-3 py-1 text-capitalize">
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="col-12 col-md-6">
                    <span className="text-muted small d-block mb-1">Recommended Storage Guidance:</span>
                    <p className="text-bright small mb-0">{pubchemResult.storage}</p>
                  </div>
                </div>

                <div className="border-top border-secondary border-opacity-10 pt-3 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
                  <span className="text-muted small"><i className="bi bi-info-circle me-1"></i>Found in PubChem registry database. Import to inventory to use in lab analysis.</span>
                  <button
                    type="button"
                    onClick={handleImportPubChem}
                    className="btn btn-glow-primary py-2 px-4 border-0"
                  >
                    <i className="bi bi-cloud-arrow-down-fill me-2"></i>Import to Local Inventory
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Custom Modal for Full Details */}
      {selectedChemical && (
        <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style={{ zIndex: 1050, background: theme === 'dark' ? 'rgba(5, 7, 13, 0.85)' : 'rgba(15, 23, 42, 0.45)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-panel p-4 col-11 col-md-8 col-lg-6 mx-auto border-info border-opacity-20 fade-in-element shadow-lg">
            {/* Modal Header */}
            <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom border-secondary border-opacity-25">
              <div className="d-flex align-items-baseline gap-2">
                <h4 className="text-bright fw-bold mb-0">{selectedChemical.name}</h4>
                <span className="fs-5 text-info fw-semibold">({formatFormula(selectedChemical.formula)})</span>
              </div>
              <button 
                type="button" 
                className={`btn-close ${theme === 'dark' ? 'btn-close-white' : ''}`} 
                onClick={() => setSelectedChemical(null)}
              ></button>
            </div>

            {/* Modal Body */}
            <div className="modal-body overflow-y-auto" style={{ maxHeight: '60vh' }}>
              <div className="row g-3 mb-4">
                <div className="col-6 col-sm-4">
                  <div className="p-3 bg-white bg-opacity-5 rounded-3">
                    <span className="text-muted d-block small mb-1">Molar Mass</span>
                    <strong className="text-bright">{selectedChemical.molarMass} g/mol</strong>
                  </div>
                </div>
                <div className="col-6 col-sm-4">
                  <div className="p-3 bg-white bg-opacity-5 rounded-3">
                    <span className="text-muted d-block small mb-1">Density</span>
                    <strong className="text-bright">{selectedChemical.density}</strong>
                  </div>
                </div>
                <div className="col-12 col-sm-4">
                  <div className="p-3 bg-white bg-opacity-5 rounded-3">
                    <span className="text-muted d-block small mb-1">Physical State</span>
                    <strong className="text-bright">{selectedChemical.physicalState} ({selectedChemical.colour})</strong>
                  </div>
                </div>
              </div>

              {/* Hazard profile */}
              <div className="mb-4">
                <h6 className="text-bright fw-semibold mb-2"><i className="bi bi-exclamation-triangle me-2 text-danger"></i>Hazard Evaluation</h6>
                <div className="d-flex flex-wrap gap-2 mb-2">
                  {selectedChemical.hazards.map((h, i) => (
                    <span key={i} className={`badge rounded-pill ${getHazardBadgeClass(h)} fs-7 px-3 py-1.5`}>
                      {h}
                    </span>
                  ))}
                </div>
              </div>

              {/* Storage guidelines */}
              <div className="mb-4">
                <h6 className="text-bright fw-semibold mb-1"><i className="bi bi-safe me-2 text-warning"></i>Storage Instructions</h6>
                <p className="text-muted small bg-white bg-opacity-5 p-3 rounded-3 border-start border-warning border-3">
                  {selectedChemical.storage}
                </p>
              </div>

              {/* Common uses */}
              <div className="mb-2">
                <h6 className="text-bright fw-semibold mb-2"><i className="bi bi-box-seam me-2 text-info"></i>Applications & Uses</h6>
                <ul className="text-muted small ps-3">
                  {selectedChemical.uses.map((use, index) => (
                    <li key={index} className="mb-1">{use}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="d-flex justify-content-end gap-2 pt-3 mt-3 border-top border-secondary border-opacity-25">
              <button onClick={() => setSelectedChemical(null)} className="btn btn-sm btn-glass-secondary">
                Close
              </button>
              <button 
                onClick={() => {
                  handleUseInCalculator(selectedChemical)
                  setSelectedChemical(null)
                }} 
                className="btn btn-sm btn-glow-primary"
              >
                <i className="bi bi-calculator me-1"></i>Open in Calculators
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Custom Modal for Adding Chemical */}
      {showAddForm && (
        <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style={{ zIndex: 1050, background: theme === 'dark' ? 'rgba(5, 7, 13, 0.85)' : 'rgba(15, 23, 42, 0.45)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-panel p-4 col-11 col-md-8 col-lg-6 mx-auto border-info border-opacity-20 fade-in-element shadow-lg">
            {/* Modal Header */}
            <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom border-secondary border-opacity-25">
              <h4 className="text-bright fw-bold mb-0">Add Custom Chemical</h4>
              <button 
                type="button" 
                className={`btn-close ${theme === 'dark' ? 'btn-close-white' : ''}`} 
                onClick={() => setShowAddForm(false)}
              ></button>
            </div>

            {/* Form */}
            <form onSubmit={handleFormSubmit}>
              <div className="modal-body overflow-y-auto" style={{ maxHeight: '60vh' }}>
                {formError && (
                  <div className="alert alert-danger bg-transparent border-danger text-danger py-2 small mb-3">
                    <i className="bi bi-exclamation-octagon me-2"></i>{formError}
                  </div>
                )}
                {successMessage && (
                  <div className="alert alert-success bg-transparent border-success text-success py-2 small mb-3">
                    <i className="bi bi-check-circle me-2"></i>{successMessage}
                  </div>
                )}

                <div className="row g-3">
                  <div className="col-12 col-sm-6">
                    <label className="form-label mb-1">Chemical Name *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      name="name" 
                      required 
                      placeholder="e.g. Sodium Bicarbonate"
                      value={formData.name}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-6 col-sm-3">
                    <label className="form-label mb-1">Formula *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      name="formula" 
                      required 
                      placeholder="e.g. NaHCO3"
                      value={formData.formula}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-6 col-sm-3">
                    <label className="form-label mb-1">Molar Mass *</label>
                    <input 
                      type="number" 
                      step="0.001" 
                      className="form-control" 
                      name="molarMass" 
                      required 
                      placeholder="g/mol"
                      value={formData.molarMass}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="col-6 col-sm-4">
                    <label className="form-label mb-1">Physical State *</label>
                    <select 
                      className="form-select" 
                      name="physicalState" 
                      value={formData.physicalState}
                      onChange={handleInputChange}
                    >
                      <option value="Solid">Solid</option>
                      <option value="Liquid">Liquid</option>
                      <option value="Gas">Gas</option>
                      <option value="Solution">Solution</option>
                    </select>
                  </div>
                  <div className="col-6 col-sm-4">
                    <label className="form-label mb-1">Colour *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      name="colour" 
                      required 
                      placeholder="e.g. White / Colorless"
                      value={formData.colour}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="col-12 col-sm-4">
                    <label className="form-label mb-1">Density *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      name="density" 
                      required 
                      placeholder="e.g. 2.2 g/cm³ or 1.1 g/mL"
                      value={formData.density}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label mb-1">Safety Hazards (comma-separated)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      name="hazards" 
                      placeholder="e.g. Corrosive, Toxic, Irritant (or Safe)"
                      value={formData.hazards}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label mb-1">Storage Instructions *</label>
                    <textarea 
                      className="form-control" 
                      name="storage" 
                      rows="2" 
                      required
                      placeholder="Storage guidelines..."
                      value={formData.storage}
                      onChange={handleInputChange}
                    ></textarea>
                  </div>

                  <div className="col-12">
                    <label className="form-label mb-1">Applications / Uses (comma-separated)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      name="uses" 
                      placeholder="e.g. Antacid, Baking, Fire extinguisher"
                      value={formData.uses}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="d-flex justify-content-end gap-2 pt-3 mt-3 border-top border-secondary border-opacity-25">
                <button type="button" onClick={() => setShowAddForm(false)} className="btn btn-sm btn-glass-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-sm btn-glow-primary">
                  Save Chemical
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
