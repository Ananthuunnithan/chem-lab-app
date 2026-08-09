import React, { useState, useEffect } from 'react'
import axios from 'axios'
import ChemicalDatabase from './components/ChemicalDatabase.jsx'
import Calculators from './components/Calculators.jsx'
import ReactionAssistant from './components/ReactionAssistant.jsx'
import ExperimentAnalysis from './components/ExperimentAnalysis.jsx'

// Inline placeholders for other views until we create their dedicated files in subsequent steps
function DashboardView({ setActiveTab, setCalculatorPreset }) {
  return (
    <div className="fade-in-element">
      <div className="row g-4 mb-4">
        <div className="col-12 col-md-8">
          <div className="glass-panel p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <h2 className="text-bright fw-semibold mb-2">Welcome to Digital Chemistry Lab Assistant</h2>
              <p className="text-muted">
                An integrated workspace designed to streamline laboratory computations, reaction analysis, and chemical property referencing.
              </p>
            </div>
            <div className="mt-4 d-flex gap-3 flex-wrap">
              <button onClick={() => setActiveTab('chemicals')} className="btn btn-glow-primary">
                <i className="bi bi-search me-2"></i>Browse Chemicals
              </button>
              <button onClick={() => setActiveTab('calculators')} className="btn btn-glass-secondary">
                <i className="bi bi-calculator me-2"></i>Quick Calculator
              </button>
            </div>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="glass-panel p-4 h-100">
            <h4 className="text-bright fw-semibold mb-3">Quick Presets</h4>
            <p className="text-muted small">Select a chemical to configure calculators instantly:</p>
            <div className="d-flex flex-column gap-2">
              <button 
                onClick={() => {
                  setCalculatorPreset({ name: 'HCl', molarMass: 36.46 });
                  setActiveTab('calculators');
                }} 
                className="btn btn-glass-secondary text-start btn-sm py-2"
              >
                <i className="bi bi-funnel me-2 text-info"></i>Hydrochloric Acid (HCl) - 36.46 g/mol
              </button>
              <button 
                onClick={() => {
                  setCalculatorPreset({ name: 'NaOH', molarMass: 40.00 });
                  setActiveTab('calculators');
                }} 
                className="btn btn-glass-secondary text-start btn-sm py-2"
              >
                <i className="bi bi-funnel me-2 text-warning"></i>Sodium Hydroxide (NaOH) - 40.00 g/mol
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-md-3">
          <div className="glass-panel p-4 glass-card text-center h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="fs-1 text-info mb-2"><i className="bi bi-calculator"></i></div>
              <h5 className="text-bright">Laboratory Calculators</h5>
              <p className="text-muted small">Perform molarity, dilution, and mass calculations with steps and units.</p>
            </div>
            <button onClick={() => setActiveTab('calculators')} className="btn btn-sm btn-glass-secondary mt-2">Open Tools</button>
          </div>
        </div>
        <div className="col-12 col-md-3">
          <div className="glass-panel p-4 glass-card text-center h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="fs-1 text-warning mb-2"><i className="bi bi-node-plus"></i></div>
              <h5 className="text-bright">Reaction Assistant</h5>
              <p className="text-muted small">Search and balance chemical equations, discover reaction properties, and list observations.</p>
            </div>
            <button onClick={() => setActiveTab('reactions')} className="btn btn-sm btn-glass-secondary mt-2">Find Reactions</button>
          </div>
        </div>
        <div className="col-12 col-md-3">
          <div className="glass-panel p-4 glass-card text-center h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="fs-1 text-success mb-2"><i className="bi bi-journal-medical"></i></div>
              <h5 className="text-bright">Chemical Database</h5>
              <p className="text-muted small">Look up molecular weights, safety hazard sheets, and usages of common chemical agents.</p>
            </div>
            <button onClick={() => setActiveTab('chemicals')} className="btn btn-sm btn-glass-secondary mt-2">View Database</button>
          </div>
        </div>
        <div className="col-12 col-md-3">
          <div className="glass-panel p-4 glass-card text-center h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="fs-1 text-danger mb-2"><i className="bi bi-clipboard-pulse"></i></div>
              <h5 className="text-bright">Experiment Analysis</h5>
              <p className="text-muted small">Walk through interactive steps, check safety precautions, and perform real-time stoichiometric/titration analysis.</p>
            </div>
            <button onClick={() => setActiveTab('experiments')} className="btn btn-sm btn-glass-secondary mt-2">Launch Lab</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedChemical, setSelectedChemical] = useState(null)
  const [calculatorPreset, setCalculatorPreset] = useState(null)
  const [experimentPreset, setExperimentPreset] = useState(null)
  const [backendStatus, setBackendStatus] = useState('Checking...')
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark')

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme')
    } else {
      document.documentElement.classList.remove('light-theme')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    axios.get('/api/health')
      .then(res => {
        if (res.data.status === 'ok') {
          setBackendStatus('Connected')
        } else {
          setBackendStatus('Degraded')
        }
      })
      .catch(() => {
        setBackendStatus('Disconnected')
      })
  }, [])

  return (
    <div className="container-fluid py-4 h-100">
      <div className="row g-4 min-vh-100">
        {/* Sidebar Nav */}
        <nav className="col-12 col-lg-3 col-xl-2">
          <div className="glass-panel p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="d-flex align-items-center mb-4 ps-2">
                <span className="fs-4 fw-bold tracking-wider text-bright">
                  🧪 LAB ASSISTANT
                </span>
              </div>
              <hr className="text-muted opacity-25" />
              <div className="mt-4">
                <div 
                  onClick={() => setActiveTab('dashboard')} 
                  className={`sidebar-link ${activeTab === 'dashboard' ? 'active' : ''}`}
                >
                  <i className="bi bi-grid-1x2"></i>Dashboard
                </div>
                <div 
                  onClick={() => setActiveTab('chemicals')} 
                  className={`sidebar-link ${activeTab === 'chemicals' ? 'active' : ''}`}
                >
                  <i className="bi bi-journal-medical"></i>Chemicals
                </div>
                <div 
                  onClick={() => setActiveTab('reactions')} 
                  className={`sidebar-link ${activeTab === 'reactions' ? 'active' : ''}`}
                >
                  <i className="bi bi-node-plus"></i>Reactions
                </div>
                <div 
                  onClick={() => setActiveTab('calculators')} 
                  className={`sidebar-link ${activeTab === 'calculators' ? 'active' : ''}`}
                >
                  <i className="bi bi-calculator"></i>Calculators
                </div>
                <div 
                  onClick={() => setActiveTab('experiments')} 
                  className={`sidebar-link ${activeTab === 'experiments' ? 'active' : ''}`}
                >
                  <i className="bi bi-clipboard-pulse"></i>Experiment Analysis
                </div>
              </div>
            </div>
            
            {/* System Status Tracker */}
            <div className="mt-5 pt-3 border-top border-secondary border-opacity-10 small">
              <div className="d-flex align-items-center justify-content-between">
                <span className="text-muted">Core Server:</span>
                <span className={`badge ${
                  backendStatus === 'Connected' ? 'bg-success text-dark' : 
                  backendStatus === 'Checking...' ? 'bg-warning text-dark' : 'bg-danger'
                }`}>
                  {backendStatus}
                </span>
              </div>
            </div>
          </div>
        </nav>

        {/* Content Area */}
        <main className="col-12 col-lg-9 col-xl-10">
          <header className="glass-panel p-4 mb-4 d-flex justify-content-between align-items-center">
            <div>
              <span className="text-muted small text-uppercase fw-semibold tracking-wider">Active Workspace</span>
              <h1 className="h3 text-bright fw-bold mb-0">
                {activeTab === 'dashboard' && 'Dashboard'}
                {activeTab === 'chemicals' && 'Chemical Database (Module 3)'}
                {activeTab === 'reactions' && 'Reaction Assistant (Module 2)'}
                {activeTab === 'calculators' && 'Laboratory Calculators (Module 1)'}
                {activeTab === 'experiments' && 'Experiment Analysis & Safety (Module 4)'}
              </h1>
            </div>
            <div className="d-flex align-items-center gap-3">
              <button
                onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
                className="btn btn-glass-secondary px-3 py-2 d-flex align-items-center gap-2"
                title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Read Mode`}
              >
                {theme === 'dark' ? (
                  <>
                    <i className="bi bi-sun-fill text-warning"></i>
                    <span className="d-none d-md-inline small fw-medium">Light Read Mode</span>
                  </>
                ) : (
                  <>
                    <i className="bi bi-moon-stars-fill text-primary"></i>
                    <span className="d-none d-md-inline small fw-medium">Dark Read Mode</span>
                  </>
                )}
              </button>
              <div className="text-end d-none d-sm-block">
                <span className="text-muted small">Workspace Environment v1.0</span>
              </div>
            </div>
          </header>

          {/* Tab Routing */}
          <div className="tab-content h-100">
            {activeTab === 'dashboard' && (
              <DashboardView 
                setActiveTab={setActiveTab} 
                setCalculatorPreset={setCalculatorPreset} 
              />
            )}
            {activeTab === 'chemicals' && (
              <ChemicalDatabase 
                setActiveTab={setActiveTab} 
                setCalculatorPreset={setCalculatorPreset} 
                theme={theme}
              />
            )}
            {activeTab === 'reactions' && (
              <ReactionAssistant 
                theme={theme} 
                onLaunchExperiment={(exp) => {
                  setExperimentPreset(exp)
                  setActiveTab('experiments')
                }}
              />
            )}
            {activeTab === 'calculators' && (
              <Calculators 
                calculatorPreset={calculatorPreset} 
                setCalculatorPreset={setCalculatorPreset} 
              />
            )}
            {activeTab === 'experiments' && (
              <ExperimentAnalysis 
                theme={theme} 
                experimentPreset={experimentPreset}
                setExperimentPreset={setExperimentPreset}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

export default App
