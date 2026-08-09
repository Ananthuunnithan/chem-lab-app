import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { balanceEquation, cleanFormula } from './balancer.js'
import { formatFormula } from './ChemicalDatabase.jsx'

// Helper to format a single chemical term (coefficient + formula) into JSX
function formatTermReact(term) {
  const match = term.match(/^([0-9\s]*)(.*)$/);
  if (!match) return <span>{term}</span>;
  const coeff = match[1] ? match[1].trim() : '';
  const formula = match[2] ? match[2].trim() : '';
  return (
    <span className="d-inline-flex align-items-center">
      {coeff && <strong className="text-info me-1 fs-5">{coeff}</strong>}
      <span className="font-monospace fw-semibold">{formatFormula(formula)}</span>
    </span>
  );
}

// Helper to format a full equation string into JSX
export function formatEquationReact(eqStr) {
  if (!eqStr) return '';
  const arrow = eqStr.includes('->') ? '->' : eqStr.includes('=') ? '=' : '';
  if (!arrow) return <span>{eqStr}</span>;

  const parts = eqStr.split(arrow);
  if (parts.length !== 2) return <span>{eqStr}</span>;

  const reactants = parts[0].split('+').map(t => t.trim());
  const products = parts[1].split('+').map(t => t.trim());

  return (
    <span className="d-flex align-items-center flex-wrap gap-1 py-1">
      {reactants.map((r, i) => (
        <span key={`r-${i}`} className="d-flex align-items-center">
          {formatTermReact(r)}
          {i < reactants.length - 1 && <span className="mx-2 text-muted fw-bold">+</span>}
        </span>
      ))}
      <span className="mx-3 text-info fw-bold fs-5">→</span>
      {products.map((p, i) => (
        <span key={`p-${i}`} className="d-flex align-items-center">
          {formatTermReact(p)}
          {i < products.length - 1 && <span className="mx-2 text-muted fw-bold">+</span>}
        </span>
      ))}
    </span>
  );
}

export default function ReactionAssistant({ theme, onLaunchExperiment }) {
  const [activeSubTab, setActiveSubTab] = useState('balancer') // 'balancer' or 'database'
  const [allExperiments, setAllExperiments] = useState([])

  // Fetch experiments on mount for local matching
  useEffect(() => {
    axios.get('/api/experiments')
      .then(res => setAllExperiments(res.data))
      .catch(err => console.error('Error fetching experiments for recommender:', err))
  }, [])

  const findMatchingExperiment = (equation) => {
    if (!equation || !allExperiments.length) return null
    const clean = (f) => f.replace(/^[0-9\s]*/, '').replace(/\([a-zA-Z]+\)/g, '').trim().toLowerCase()

    const parts = equation.split(/->|→|=/)
    const lhs = parts[0] ? parts[0].split('+').map(clean) : []
    const rhs = parts[1] ? parts[1].split('+').map(clean) : []

    return allExperiments.find(exp => {
      const expReactants = exp.reactants.map(clean)
      const expProducts = exp.products.map(clean)

      const reactantOverlap = lhs.some(r => expReactants.includes(r))
      const productOverlap = rhs.some(p => expProducts.includes(p))
      return reactantOverlap || productOverlap
    })
  }

  // Balancer States
  const [equationInput, setEquationInput] = useState('')
  const [balancerResult, setBalancerResult] = useState(null)
  const [balancerError, setBalancerError] = useState('')

  // Database States
  const [searchQuery, setSearchQuery] = useState('')
  const [reactions, setReactions] = useState([])
  const [loading, setLoading] = useState(false)

  // Balancer presets
  const presets = [
    { name: 'Combustion of Propane', eq: 'C3H8 + O2 -> CO2 + H2O' },
    { name: 'Synthesis of Water', eq: 'H2 + O2 -> H2O' },
    { name: 'Iron & Chlorine', eq: 'Fe + Cl2 -> FeCl3' },
    { name: 'Acid Neutralization', eq: 'HCl + NaOH -> NaCl + H2O' },
    { name: 'Complex Redox', eq: 'KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2' },
    { name: 'Copper & Nitric Acid', eq: 'Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O' }
  ]

  const handleBalanceSubmit = (e) => {
    e.preventDefault()
    setBalancerError('')
    setBalancerResult(null)

    if (!equationInput.trim()) {
      setBalancerError('Please enter a chemical equation to balance.')
      return
    }

    const res = balanceEquation(equationInput)
    if (res.success) {
      setBalancerResult(res)
    } else {
      setBalancerError(res.error)
    }
  }

  // Load database reactions on search query change
  useEffect(() => {
    if (activeSubTab !== 'database') return

    const fetchReactions = async () => {
      setLoading(true)
      try {
        const response = await axios.get(`/api/reactions?q=${searchQuery}`)
        setReactions(response.data)
      } catch (err) {
        console.error('Error fetching reactions:', err)
      } finally {
        setLoading(false)
      }
    }

    const delayDebounceFn = setTimeout(() => {
      fetchReactions()
    }, 250)

    return () => clearTimeout(delayDebounceFn)
  }, [searchQuery, activeSubTab])

  return (
    <div className="fade-in-element">
      {/* Sub-navigation Tabs */}
      <div className="glass-panel p-2 mb-4 d-inline-flex gap-2">
        <button
          onClick={() => setActiveSubTab('balancer')}
          className={`btn btn-sm ${activeSubTab === 'balancer' ? 'btn-glow-primary' : 'btn-glass-secondary'}`}
        >
          <i className="bi bi-sliders me-2"></i>Equation Balancer
        </button>
        <button
          onClick={() => setActiveSubTab('database')}
          className={`btn btn-sm ${activeSubTab === 'database' ? 'btn-glow-primary' : 'btn-glass-secondary'}`}
        >
          <i className="bi bi-server me-2"></i>Reaction Directory
        </button>
      </div>

      {/* --- SUB-TAB 1: EQUATION BALANCER --- */}
      {activeSubTab === 'balancer' && (
        <div className="row g-4">
          {/* Input Form Column */}
          <div className="col-12 col-lg-6">
            <div className="glass-panel p-4 h-100">
              <h4 className="text-bright fw-semibold mb-3">Balance Chemical Equations</h4>
              <p className="text-muted small mb-4">
                Enter an unbalanced equation using capital letters for elements, numbers for subscripts, 
                and separate substances with a <code>+</code>. Use <code>-&gt;</code> or <code>=</code> for the reaction arrow.
              </p>

              <form onSubmit={handleBalanceSubmit}>
                <div className="mb-4">
                  <label htmlFor="equation" className="form-label mb-2">Chemical Equation</label>
                  <input
                    type="text"
                    id="equation"
                    className="form-control form-control-lg font-monospace fs-5 text-info"
                    placeholder="e.g., Fe + O2 -> Fe2O3"
                    value={equationInput}
                    onChange={(e) => setEquationInput(e.target.value)}
                  />
                </div>

                <div className="d-grid gap-2">
                  <button type="submit" className="btn btn-glow-primary py-3">
                    <i className="bi bi-lightning-charge me-2"></i>Compute Balanced Equation
                  </button>
                </div>
              </form>

              {/* Presets / Examples */}
              <div className="mt-4">
                <h6 className="text-muted fw-semibold small mb-2">Try these examples:</h6>
                <div className="d-flex flex-wrap gap-2">
                  {presets.map((preset, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setEquationInput(preset.eq)
                        // Trigger immediate balancing
                        const res = balanceEquation(preset.eq)
                        if (res.success) {
                          setBalancerResult(res)
                          setBalancerError('')
                        } else {
                          setBalancerError(res.error)
                          setBalancerResult(null)
                        }
                      }}
                      className="btn btn-glass-secondary btn-sm py-1 px-2 font-monospace small"
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Result Column */}
          <div className="col-12 col-lg-6">
            <div className="h-100">
              {/* Initial State / Prompt */}
              {!balancerResult && !balancerError && (
                <div className="glass-panel p-5 h-100 d-flex flex-column align-items-center justify-content-center text-center text-muted">
                  <i className="bi bi-gear-wide-connected fs-1 text-info mb-3 animation-pulse"></i>
                  <h5>Awaiting Computation</h5>
                  <p className="small mb-0">Input a chemical equation or select an example on the left to balance atoms.</p>
                </div>
              )}

              {/* Error Alert */}
              {balancerError && (
                <div className="glass-panel p-4 h-100 border-danger border-opacity-25 d-flex flex-column justify-content-center">
                  <div className="alert alert-danger bg-transparent border-danger text-danger mb-0">
                    <h5 className="alert-heading d-flex align-items-center">
                      <i className="bi bi-exclamation-triangle-fill me-2"></i>Balancing Error
                    </h5>
                    <p className="small mb-0 mt-2">{balancerError}</p>
                    <hr className="border-danger opacity-25" />
                    <p className="small mb-0">
                      💡 Tip: Verify spelling of element symbols (e.g. <code>Na</code> instead of <code>na</code>) 
                      and ensure parentheses are balanced correctly.
                    </p>
                  </div>
                </div>
              )}

              {/* Success Result Panel */}
              {balancerResult && (
                <div className="glass-panel p-4 fade-in-element">
                  <h5 className="text-muted small text-uppercase tracking-wider fw-bold mb-3">Balanced Output</h5>
                  
                  {/* Balanced Equation Block */}
                  <div className="p-4 bg-dark bg-opacity-40 border border-success border-opacity-20 rounded-3 mb-4">
                  <h5 className="text-success fw-bold small text-uppercase tracking-wider mb-2">Balanced Reaction</h5>
                  <div className="fs-4 text-bright">
                    {formatEquationReact(balancerResult.balancedEquation)}
                  </div>
                </div>

                {(() => {
                  const match = findMatchingExperiment(balancerResult.balancedEquation);
                  return match && onLaunchExperiment ? (
                    <div className="alert alert-info py-3 px-3 border-info border-opacity-20 bg-info bg-opacity-10 text-bright rounded-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4 fade-in-element">
                      <div className="d-flex align-items-center gap-3">
                        <div className="fs-3 text-info"><i className="bi bi-clipboard-pulse"></i></div>
                        <div>
                          <h6 className="mb-1 text-info fw-bold">Laboratory Guide Available!</h6>
                          <p className="mb-0 small text-muted">You can perform interactive checklist and safety analysis for <strong>{match.title}</strong>.</p>
                        </div>
                      </div>
                      <button 
                        type="button"
                        onClick={() => onLaunchExperiment(match)}
                        className="btn btn-glow-primary btn-sm py-2 px-3 border-0 text-nowrap align-self-start align-self-sm-center"
                      >
                        Launch Lab Workspace
                      </button>
                    </div>
                  ) : null;
                })()}

                  <h5 className="text-muted small text-uppercase tracking-wider fw-bold mb-3">Atom Verification</h5>
                  <div className="table-responsive">
                    <table className="table table-borderless align-middle mb-0">
                      <thead>
                        <tr className="border-bottom border-secondary border-opacity-25 text-muted small">
                          <th className="pb-2">Element</th>
                          <th className="text-center pb-2">Reactants (Left)</th>
                          <th className="text-center pb-2">Status</th>
                          <th className="text-center pb-2">Products (Right)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.keys(balancerResult.reactantsAtomCounts).map((elem) => (
                          <tr key={elem} className="border-bottom border-secondary border-opacity-10">
                            <td>
                              <span className="font-monospace fw-bold text-bright fs-5">{elem}</span>
                            </td>
                            <td className="text-center">
                              <span className="badge bg-secondary py-2 px-3 fs-6">
                                {balancerResult.reactantsAtomCounts[elem]}
                              </span>
                            </td>
                            <td className="text-center">
                              <span className="badge badge-success-custom py-1 px-2 rounded-pill small">
                                <i className="bi bi-check-lg me-1"></i>Balanced
                              </span>
                            </td>
                            <td className="text-center">
                              <span className="badge bg-secondary py-2 px-3 fs-6">
                                {balancerResult.productsAtomCounts[elem]}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- SUB-TAB 2: REACTION DIRECTORY --- */}
      {activeSubTab === 'database' && (
        <div>
          {/* Search bar */}
          <div className="glass-panel p-4 mb-4">
            <div className="row align-items-center">
              <div className="col-12 col-md-6 mb-3 mb-md-0">
                <h4 className="text-bright fw-semibold mb-2">Reaction Library Lookup</h4>
                <p className="text-muted small mb-0">Search by chemical formula (e.g. "CuSO4"), reactant name, or reaction type.</p>
              </div>
              <div className="col-12 col-md-6">
                <div className="input-group">
                  <span className="input-group-text bg-transparent border-secondary border-opacity-25 text-muted">
                    <i className="bi bi-search"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search reactions (e.g. Neutralization, H2O, Combustion)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button className="btn btn-outline-secondary border-opacity-25" onClick={() => setSearchQuery('')}>
                      <i className="bi bi-x"></i>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Loading spinner */}
          {loading && (
            <div className="text-center my-5">
              <div className="spinner-border text-info" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="text-muted mt-2 small">Searching reaction database...</p>
            </div>
          )}

          {/* Reaction Results Grid */}
          {!loading && (
            <div className="row g-4">
              {reactions.length > 0 ? (
                reactions.map((rxn) => (
                  <div key={rxn._id} className="col-12 col-xl-6">
                    <div className="glass-panel p-4 h-100 d-flex flex-column justify-content-between">
                      <div>
                        {/* Type & Thermo Tag */}
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <span className="badge badge-info-custom">{rxn.type}</span>
                          <span className={`badge ${rxn.isExothermic ? 'badge-hazard text-danger' : 'badge-success-custom text-success'}`}>
                            {rxn.isExothermic ? 'Exothermic' : 'Endothermic'}
                          </span>
                        </div>

                        {/* Reaction Equation */}
                        <div className="fs-5 text-bright py-2 border-bottom border-secondary border-opacity-10 mb-3">
                          {formatEquationReact(rxn.equation)}
                        </div>

                        {/* Conditions & Enthalpy */}
                        <div className="row g-3 mb-3 small">
                          <div className="col-6">
                            <span className="text-muted d-block">Conditions:</span>
                            <span className="text-bright fw-semibold"><i className="bi bi-lightning-charge text-warning me-1"></i>{rxn.conditions || 'Room Temp'}</span>
                          </div>
                          <div className="col-6">
                            <span className="text-muted d-block">Enthalpy (ΔH):</span>
                            <span className={`fw-bold ${rxn.enthalpyChange < 0 ? 'text-danger' : 'text-success'}`}>
                              {rxn.enthalpyChange !== null ? `${rxn.enthalpyChange > 0 ? '+' : ''}${rxn.enthalpyChange} kJ/mol` : 'N/A'}
                            </span>
                          </div>
                        </div>

                        {/* Observations */}
                        <div className="p-3 bg-white bg-opacity-5 rounded-3 mb-3">
                          <span className="text-muted small d-block mb-1"><i className="bi bi-eye text-info me-1"></i>Observations:</span>
                          <p className="text-main small mb-0 font-italic">{rxn.observations}</p>
                        </div>
                      </div>

                      {/* Visual Thermodynamic Profile Card */}
                      <div className="border-top border-secondary border-opacity-10 pt-3 mt-2">
                        <div className="d-flex justify-content-between align-items-center text-muted small">
                          <span>Energy Pathway profile:</span>
                          <strong className="text-bright">
                            {rxn.isExothermic ? (
                              <span>Reactants → Products + <i className="bi bi-fire text-danger"></i> Heat</span>
                            ) : (
                              <span>Reactants + <i className="bi bi-thermometer-half text-info"></i> Heat → Products</span>
                            )}
                          </strong>
                        </div>
                        {/* Enthalpy line progress */}
                        <div className="progress bg-secondary bg-opacity-20 mt-2" style={{ height: '6px' }}>
                          <div 
                            className={`progress-bar ${rxn.isExothermic ? 'bg-danger' : 'bg-success'}`}
                            role="progressbar" 
                            style={{ 
                              width: '100%', 
                              opacity: 0.35,
                              boxShadow: rxn.isExothermic ? '0 0 10px rgba(220, 53, 69, 0.5)' : '0 0 10px rgba(40, 167, 69, 0.5)'
                            }}
                          ></div>
                        </div>

                        {(() => {
                          const match = findMatchingExperiment(rxn.equation);
                          return match && onLaunchExperiment ? (
                            <button 
                              type="button"
                              onClick={() => onLaunchExperiment(match)}
                              className="btn btn-sm btn-outline-info w-100 py-2 mt-3"
                            >
                              <i className="bi bi-clipboard-pulse me-1"></i>Run Interactive Lab Analysis
                            </button>
                          ) : null;
                        })()}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-12">
                  <div className="glass-panel p-5 text-center text-muted">
                    <i className="bi bi-search-heart fs-1 text-secondary mb-3"></i>
                    <h5>No Reactions Found</h5>
                    <p className="small mb-0">Try typing elements (e.g. "H2"), product/reactants (e.g. "Fe"), or types (e.g. "Decomposition").</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
