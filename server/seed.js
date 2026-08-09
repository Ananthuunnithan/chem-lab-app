import mongoose from 'mongoose'
import dotenv from 'dotenv'
import Chemical from './models/Chemical.js'
import Reaction from './models/Reaction.js'
import Experiment from './models/Experiment.js'

// Load environment variables
dotenv.config()

const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/chemistry-app'

const sampleChemicals = [
  {
    name: 'Hydrochloric Acid',
    formula: 'HCl',
    molarMass: 36.46,
    physicalState: 'Liquid',
    colour: 'Colorless',
    density: '1.19 g/mL',
    hazards: ['Corrosive', 'Toxic', 'Irritant'],
    storage: 'Store in a dedicated acid cabinet. Keep container tightly closed and away from bases.',
    uses: ['Laboratory reagent', 'pH adjustment', 'Metal pickling', 'Production of organic compounds']
  },
  {
    name: 'Sodium Hydroxide',
    formula: 'NaOH',
    molarMass: 40.00,
    physicalState: 'Solid (Pellets)',
    colour: 'White',
    density: '2.13 g/cm³',
    hazards: ['Corrosive', 'Toxic'],
    storage: 'Highly hygroscopic. Store in airtight plastic containers. Keep away from acids and moisture.',
    uses: ['Alkaline agent', 'Soap and detergent making', 'Chemical synthesis', 'Drain cleaner']
  },
  {
    name: 'Sulfuric Acid',
    formula: 'H2SO4',
    molarMass: 98.08,
    physicalState: 'Liquid',
    colour: 'Colorless',
    density: '1.84 g/mL',
    hazards: ['Corrosive', 'Oxidizer', 'Reactive'],
    storage: 'Store in original containers in a cool, dry, ventilated area. Never add water directly to acid.',
    uses: ['Acid catalyst', 'Battery electrolyte', 'Fertilizer manufacturing', 'Dehydrating agent']
  },
  {
    name: 'Sodium Chloride',
    formula: 'NaCl',
    molarMass: 58.44,
    physicalState: 'Solid (Crystalline)',
    colour: 'White',
    density: '2.16 g/cm³',
    hazards: ['Safe'],
    storage: 'Store in a dry location at room temperature. Keep container closed.',
    uses: ['Food preservation', 'Saline solutions', 'Ice melting agent', 'Chemical industry feedstock']
  },
  {
    name: 'Iron',
    formula: 'Fe',
    molarMass: 55.85,
    physicalState: 'Solid (Powder/Turnings)',
    colour: 'Grey',
    density: '7.87 g/cm³',
    hazards: ['Flammable solid'],
    storage: 'Keep away from open flames, heat, and moisture. Store under inert atmosphere if fine powder.',
    uses: ['Catalyst in chemical reactions', 'Structural alloy component', 'Magnet manufacturing']
  },
  {
    name: 'Chlorine',
    formula: 'Cl2',
    molarMass: 70.90,
    physicalState: 'Gas',
    colour: 'Greenish-yellow',
    density: '3.2 g/L',
    hazards: ['Toxic', 'Corrosive', 'Oxidizer', 'Environmental hazard'],
    storage: 'Store gas cylinders in a well-ventilated, secure outdoor or isolated warehouse. Protect from sunlight.',
    uses: ['Water disinfection', 'Bleaching agent', 'PVC manufacturing', 'Synthesis of chlorinated solvents']
  },
  {
    name: 'Water',
    formula: 'H2O',
    molarMass: 18.02,
    physicalState: 'Liquid',
    colour: 'Colorless',
    density: '1.00 g/mL',
    hazards: ['Safe'],
    storage: 'Store in inert glass or plastic containers at room temperature.',
    uses: ['Universal solvent', 'Cooling medium', 'Cleaning and washing agent', 'Reactant in hydrolysis']
  },
  {
    name: 'Calcium Carbonate',
    formula: 'CaCO3',
    molarMass: 100.09,
    physicalState: 'Solid (Powder)',
    colour: 'White',
    density: '2.71 g/cm³',
    hazards: ['Safe'],
    storage: 'Store in a cool, dry area. Keep container closed to protect from ambient humidity.',
    uses: ['Antacid tablet ingredient', 'Calcium supplement', 'Construction materials', 'Agricultural lime']
  },
  {
    name: 'Nitric Acid',
    formula: 'HNO3',
    molarMass: 63.01,
    physicalState: 'Liquid',
    colour: 'Colorless to yellow',
    density: '1.51 g/mL',
    hazards: ['Corrosive', 'Oxidizer', 'Toxic'],
    storage: 'Store in a cool, dry, dark area in a dedicated acid cabinet. Keep away from organic materials.',
    uses: ['Fertilizer production', 'Explosives manufacture', 'Metal etching', 'Organic synthesis']
  },
  {
    name: 'Ammonia',
    formula: 'NH3',
    molarMass: 17.03,
    physicalState: 'Gas',
    colour: 'Colorless',
    density: '0.73 kg/m³',
    hazards: ['Toxic', 'Corrosive', 'Environmental hazard'],
    storage: 'Keep cylinders away from heat and open flames. Store in a well-ventilated area.',
    uses: ['Refrigerant', 'Fertilizer feedstock', 'Cleaning agent', 'Nitric acid synthesis']
  },
  {
    name: 'Acetic Acid',
    formula: 'CH3COOH',
    molarMass: 60.05,
    physicalState: 'Liquid',
    colour: 'Colorless',
    density: '1.05 g/mL',
    hazards: ['Flammable liquid', 'Corrosive', 'Irritant'],
    storage: 'Store in a cool, dry, well-ventilated area away from strong oxidizers and bases.',
    uses: ['Vinegar constituent', 'Ester production', 'Chemical solvent', 'Acidifier']
  },
  {
    name: 'Potassium Hydroxide',
    formula: 'KOH',
    molarMass: 56.11,
    physicalState: 'Solid (Pellets)',
    colour: 'White',
    density: '2.04 g/cm³',
    hazards: ['Corrosive', 'Toxic'],
    storage: 'Keep tightly sealed in original container to prevent moisture absorption.',
    uses: ['Biodiesel production', 'Soft soap making', 'Alkaline batteries', 'Chemical synthesis']
  },
  {
    name: 'Copper(II) Sulfate',
    formula: 'CuSO4',
    molarMass: 159.61,
    physicalState: 'Solid (Crystalline)',
    colour: 'Blue',
    density: '3.60 g/cm³',
    hazards: ['Toxic', 'Irritant', 'Environmental hazard'],
    storage: 'Store in a cool, dry, well-ventilated space. Protect from physical damage and moisture.',
    uses: ['Algaecide', 'Electroplating', 'Laboratory reagent', 'Dehydrating agent']
  },
  {
    name: 'Ammonium Chloride',
    formula: 'NH4Cl',
    molarMass: 53.49,
    physicalState: 'Solid (Crystalline)',
    colour: 'White',
    density: '1.53 g/cm³',
    hazards: ['Irritant', 'Toxic'],
    storage: 'Store in a dry place. Protect from moisture, which causes caking.',
    uses: ['Flux in soldering', 'Nitrogen source in fertilizers', 'Electrolyte in dry cell batteries', 'Expectorant']
  },
  {
    name: 'Sodium Bicarbonate',
    formula: 'NaHCO3',
    molarMass: 84.01,
    physicalState: 'Solid (Powder)',
    colour: 'White',
    density: '2.20 g/cm³',
    hazards: ['Safe'],
    storage: 'Store in a dry, cool location. Keep container tightly closed.',
    uses: ['Baking powder constituent', 'Antacid', 'pH buffer', 'Fire extinguisher powder']
  },
  {
    name: 'Sodium Carbonate',
    formula: 'Na2CO3',
    molarMass: 105.99,
    physicalState: 'Solid (Powder)',
    colour: 'White',
    density: '2.54 g/cm³',
    hazards: ['Irritant'],
    storage: 'Store in a dry, well-ventilated area away from acids and moisture.',
    uses: ['Glass manufacture', 'Water softener', 'pH regulator in swimming pools', 'Soap manufacturing']
  },
  {
    name: 'Potassium Permanganate',
    formula: 'KMnO4',
    molarMass: 158.03,
    physicalState: 'Solid (Crystalline)',
    colour: 'Purplish-bronze',
    density: '2.70 g/cm³',
    hazards: ['Oxidizer', 'Toxic', 'Environmental hazard', 'Corrosive'],
    storage: 'Keep away from combustible materials, organic substances, and acids. Store in a cool, dry place.',
    uses: ['Water treatment', 'Disinfectant', 'Oxidizing agent in chemistry labs', 'Synthesis of organic chemicals']
  },
  {
    name: 'Silver Nitrate',
    formula: 'AgNO3',
    molarMass: 169.87,
    physicalState: 'Solid (Crystalline)',
    colour: 'White',
    density: '4.35 g/cm³',
    hazards: ['Oxidizer', 'Corrosive', 'Toxic', 'Environmental hazard'],
    storage: 'Store in dark glass bottles. Keep away from light, heat, and organic materials.',
    uses: ['Photography', 'Silver plating', 'Chemical test for halides', 'Medical cauterizing agent']
  },
  {
    name: 'Barium Chloride',
    formula: 'BaCl2',
    molarMass: 208.23,
    physicalState: 'Solid (Crystalline)',
    colour: 'White',
    density: '3.86 g/cm³',
    hazards: ['Toxic', 'Irritant'],
    storage: 'Keep in a secure poison cabinet. Keep container tightly closed in a dry area.',
    uses: ['Purification of brine', 'Manufacture of pigments', 'Heat treatment salts', 'Test for sulfate ions']
  },
  {
    name: 'Ethanol',
    formula: 'C2H5OH',
    molarMass: 46.07,
    physicalState: 'Liquid',
    colour: 'Colorless',
    density: '0.789 g/mL',
    hazards: ['Flammable liquid', 'Irritant'],
    storage: 'Store in a dedicated flammables cabinet. Keep away from heat, sparks, and open flames.',
    uses: ['Disinfectant', 'Chemical solvent', 'Fuel component', 'Alcoholic beverages']
  },
  {
    name: 'Acetone',
    formula: 'CH3COCH3',
    molarMass: 58.08,
    physicalState: 'Liquid',
    colour: 'Colorless',
    density: '0.784 g/mL',
    hazards: ['Flammable liquid', 'Irritant'],
    storage: 'Store in a flammables storage cabinet. Keep away from sparks and open flames.',
    uses: ['Cleaning solvent', 'Nail polish remover', 'Extraction solvent', 'Chemical synthesis intermediate']
  },
  {
    name: 'Carbon Dioxide',
    formula: 'CO2',
    molarMass: 44.01,
    physicalState: 'Gas',
    colour: 'Colorless',
    density: '1.98 kg/m³',
    hazards: ['Safe'],
    storage: 'Keep cylinder in well-ventilated area, below 52 degrees Celsius, secured to a wall.',
    uses: ['Carbonated beverages', 'Fire suppression', 'Supercritical extraction solvent', 'Shielding gas in welding']
  },
  {
    name: 'Oxygen',
    formula: 'O2',
    molarMass: 32.00,
    physicalState: 'Gas',
    colour: 'Colorless',
    density: '1.43 g/L',
    hazards: ['Oxidizer'],
    storage: 'Keep away from grease, oil, and flammable materials. Secure cylinders upright.',
    uses: ['Respiration', 'Oxy-fuel welding', 'Rocket propellant', 'Steel production']
  },
  {
    name: 'Hydrogen',
    formula: 'H2',
    molarMass: 2.02,
    physicalState: 'Gas',
    colour: 'Colorless',
    density: '0.089 g/L',
    hazards: ['Flammable gas'],
    storage: 'Store cylinders in highly ventilated area away from oxidizers, open flames, and heat sources.',
    uses: ['Ammonia synthesis', 'Fuel cell reactant', 'Hydrogenation of vegetable oils', 'Metal refining catalyst']
  },
  {
    name: 'Nitrogen',
    formula: 'N2',
    molarMass: 28.01,
    physicalState: 'Gas',
    colour: 'Colorless',
    density: '1.25 g/L',
    hazards: ['Safe'],
    storage: 'Secure gas cylinders in a well-ventilated place away from heavy traffic.',
    uses: ['Inert atmosphere agent', 'Liquid nitrogen coolant', 'Ammonia synthesis feedstock']
  },
  {
    name: 'Glucose',
    formula: 'C6H12O6',
    molarMass: 180.16,
    physicalState: 'Solid',
    colour: 'White',
    density: '1.54 g/cm³',
    hazards: ['Safe'],
    storage: 'Store at room temperature in a dry container.',
    uses: ['Primary energy source in biology', 'Cell culture supplement', 'Intravenous rehydration fluid']
  },
  {
    name: 'Magnesium Sulfate',
    formula: 'MgSO4',
    molarMass: 120.37,
    physicalState: 'Solid (Crystalline)',
    colour: 'White',
    density: '2.66 g/cm³',
    hazards: ['Safe'],
    storage: 'Store in cool, dry area. Protect from moisture.',
    uses: ['Epsom salt bath, Agriculture fertilizer (magnesium source)', 'Drying agent in organic synthesis']
  },
  {
    name: 'Zinc Sulfate',
    formula: 'ZnSO4',
    molarMass: 161.47,
    physicalState: 'Solid (Crystalline)',
    colour: 'Colorless',
    density: '3.54 g/cm³',
    hazards: ['Toxic', 'Irritant', 'Environmental hazard'],
    storage: 'Keep in a cool, dry place in tightly closed container.',
    uses: ['Dietary supplement', 'Zinc plating', 'Dyeing mordant', 'Agricultural fertilizer']
  },
  {
    name: 'Calcium Oxide',
    formula: 'CaO',
    molarMass: 56.08,
    physicalState: 'Solid (Powder)',
    colour: 'White',
    density: '3.34 g/cm³',
    hazards: ['Corrosive', 'Irritant', 'Reactive'],
    storage: 'Store in dry location. Exothermic reaction with water. Avoid moisture.',
    uses: ['Quicklime for mortar', 'pH adjustment', 'Water purification', 'Steel manufacturing agent']
  },
  {
    name: 'Potassium Chloride',
    formula: 'KCl',
    molarMass: 74.55,
    physicalState: 'Solid (Crystalline)',
    colour: 'White',
    density: '1.98 g/cm³',
    hazards: ['Safe'],
    storage: 'Keep in a cool dry place. Keep container tightly closed.',
    uses: ['Salt substitute', 'Fertilizer component', 'Electrolyte source', 'Chemical preparation reactant']
  }
]

const sampleReactions = [
  {
    equation: 'HCl + NaOH -> NaCl + H2O',
    reactants: ['HCl', 'NaOH'],
    products: ['NaCl', 'H2O'],
    type: 'Neutralization / Double Displacement',
    observations: 'Mixing the two clear solutions releases heat (the container feels warm). No gaseous evolution or precipitate is observed.',
    enthalpyChange: -57.1,
    isExothermic: true,
    conditions: 'Room temperature'
  },
  {
    equation: '2H2 + O2 -> 2H2O',
    reactants: ['H2', 'O2'],
    products: ['H2O'],
    type: 'Synthesis / Combustion',
    observations: 'Gas mixture ignites with a loud "pop" sound. Colorless liquid droplets (water) condense on the cooler surfaces.',
    enthalpyChange: -571.6,
    isExothermic: true,
    conditions: 'Electric spark or flame'
  },
  {
    equation: 'CaCO3 -> CaO + CO2',
    reactants: ['CaCO3'],
    products: ['CaO', 'CO2'],
    type: 'Thermal Decomposition',
    observations: 'White solid is heated. Colorless gas evolves, which turns lime water milky. A white powder (calcium oxide) remains.',
    enthalpyChange: 178.0,
    isExothermic: false,
    conditions: 'Strong heating (approx. 900°C)'
  },
  {
    equation: 'Fe + CuSO4 -> FeSO4 + Cu',
    reactants: ['Fe', 'CuSO4'],
    products: ['FeSO4', 'Cu'],
    type: 'Single Displacement / Redox',
    observations: 'The brilliant blue copper sulfate solution gradually turns light green. The iron metal surfaces get covered with a reddish-brown metallic coating.',
    enthalpyChange: -150.0,
    isExothermic: true,
    conditions: 'Aqueous solution, room temperature'
  },
  {
    equation: 'CH4 + 2O2 -> CO2 + 2H2O',
    reactants: ['CH4', 'O2'],
    products: ['CO2', 'H2O'],
    type: 'Combustion',
    observations: 'Steady burning with a pale blue flame. Heat and light are released.',
    enthalpyChange: -890.3,
    isExothermic: true,
    conditions: 'Spark to ignite'
  },
  {
    equation: '2H2O2 -> 2H2O + O2',
    reactants: ['H2O2'],
    products: ['H2O', 'O2'],
    type: 'Catalytic Decomposition',
    observations: 'Rapid bubbling/effervescence as oxygen gas is released. Reaction speed increases dramatically upon adding manganese dioxide catalyst.',
    enthalpyChange: -196.4,
    isExothermic: true,
    conditions: 'Room temperature, accelerated by Catalyst (MnO2 or Yeast)'
  },
  {
    equation: 'N2 + 3H2 -> 2NH3',
    reactants: ['N2', 'H2'],
    products: ['NH3'],
    type: 'Synthesis / Industrial Catalytic',
    observations: 'Reaction occurs under high temperature and pressure. No immediate visual indicator, but ammonia gas has a characteristic pungent smell.',
    enthalpyChange: -92.4,
    isExothermic: true,
    conditions: '450°C, 200 atm, Iron catalyst'
  },
  {
    equation: 'C2H5OH + 3O2 -> 2CO2 + 3H2O',
    reactants: ['C2H5OH', 'O2'],
    products: ['CO2', 'H2O'],
    type: 'Combustion',
    observations: 'Liquid ethanol burns with a clean, light blue flame. Carbon dioxide gas and water vapor are released.',
    enthalpyChange: -1367.0,
    isExothermic: true,
    conditions: 'Ignition source / Flame'
  },
  {
    equation: 'AgNO3 + NaCl -> AgCl + NaNO3',
    reactants: ['AgNO3', 'NaCl'],
    products: ['AgCl', 'NaNO3'],
    type: 'Double Displacement / Precipitation',
    observations: 'Mixing two clear solutions instantly produces a thick, white, cloudy precipitate (Silver Chloride) which settles to the bottom.',
    enthalpyChange: -65.7,
    isExothermic: true,
    conditions: 'Aqueous solution, room temperature'
  },
  {
    equation: 'Zn + H2SO4 -> ZnSO4 + H2',
    reactants: ['Zn', 'H2SO4'],
    products: ['ZnSO4', 'H2'],
    type: 'Single Displacement / Redox',
    observations: 'Zinc metal dissolves with rapid bubbling. Colorless, flammable hydrogen gas is evolved which burns with a characteristic pop sound.',
    enthalpyChange: -153.9,
    isExothermic: true,
    conditions: 'Dilute sulfuric acid, room temperature'
  },
  {
    equation: '6CO2 + 6H2O -> C6H12O6 + 6O2',
    reactants: ['CO2', 'H2O'],
    products: ['C6H12O6', 'O2'],
    type: 'Synthesis / Photochemical',
    observations: 'Biological process in green plants using chlorophyll. Carbon dioxide and water are converted into glucose and oxygen gas.',
    enthalpyChange: 2803.0,
    isExothermic: false,
    conditions: 'Sunlight, Chlorophyll catalyst'
  },
  {
    equation: 'BaCl2 + Na2SO4 -> BaSO4 + 2NaCl',
    reactants: ['BaCl2', 'Na2SO4'],
    products: ['BaSO4', 'NaCl'],
    type: 'Double Displacement / Precipitation',
    observations: 'Upon mixing the two transparent solutions, a heavy white precipitate of Barium Sulfate immediately forms.',
    enthalpyChange: -19.2,
    isExothermic: true,
    conditions: 'Aqueous solution, room temperature'
  },
  {
    equation: 'CH3COOH + NaOH -> CH3COONa + H2O',
    reactants: ['CH3COOH', 'NaOH'],
    products: ['CH3COONa', 'H2O'],
    type: 'Neutralization',
    observations: 'The solution warms up slightly. No visible precipitate or color change is observed.',
    enthalpyChange: -56.1,
    isExothermic: true,
    conditions: 'Aqueous solution, room temperature'
  },
  {
    equation: 'HNO3 + KOH -> KNO3 + H2O',
    reactants: ['HNO3', 'KOH'],
    products: ['KNO3', 'H2O'],
    type: 'Neutralization',
    observations: 'Exothermic neutralization releases heat. Mixing the clear solutions results in a warm, colorless solution.',
    enthalpyChange: -57.3,
    isExothermic: true,
    conditions: 'Aqueous solution, room temperature'
  }
]

const sampleExperiments = [
  {
    title: 'Acid-Base Titration (HCl + NaOH)',
    description: 'Determine the unknown concentration of a Hydrochloric Acid (HCl) solution by titrating it with a standardized Sodium Hydroxide (NaOH) solution in the presence of a phenolphthalein indicator.',
    reactants: ['HCl', 'NaOH'],
    products: ['NaCl', 'H2O'],
    category: 'Quantitative Analysis',
    analysisType: 'titration',
    steps: [
      'Put on proper protective gear: safety goggles, lab coat, and chemical-resistant gloves.',
      'Rinse a clean 50 mL burette with distilled water, then with a few mL of the standard NaOH solution.',
      'Fill the burette with NaOH solution. Record the initial level (V_initial) at eye level, matching the bottom of the meniscus.',
      'Pipette exactly 25.0 mL of the unknown concentration HCl solution into a clean 250 mL Erlenmeyer flask.',
      'Add 2 to 3 drops of Phenolphthalein indicator to the HCl flask and swirl (solution should remain colorless).',
      'Carefully open the burette stopcock to slowly titrate NaOH into the flask while continuously swirling.',
      'Slow down to drop-by-drop additions as the pink color starts to linger longer in the center of the solution.',
      'Stop the titration immediately when a single drop turns the entire solution a persistent faint pink (endpoint).',
      'Record the final burette reading (V_final). The difference is the volume of NaOH titrated.',
      'Repeat the titration at least twice more to find concordant readings (within 0.1 mL).'
    ],
    precautions: [
      'Hydrochloric acid (HCl) and Sodium Hydroxide (NaOH) are highly corrosive. Avoid skin and eye contact.',
      'Keep neutralizing agents handy: sodium bicarbonate for acid spills, and citric acid or dilute acetic acid for base spills.',
      'Phenolphthalein is an irritant and chemical indicator; handle with gloves and do not ingest.',
      'In case of skin contact, immediately flush with large volumes of running water for 15 minutes.'
    ],
    isCustom: false
  },
  {
    title: 'Thermal Decomposition of Calcium Carbonate',
    description: 'Decompose calcium carbonate into calcium oxide and carbon dioxide using strong thermal energy, and perform gravimetric analysis to measure mass loss and reaction completion.',
    reactants: ['CaCO3'],
    products: ['CaO', 'CO2'],
    category: 'Reaction-Based Experiments',
    analysisType: 'gravimetric',
    steps: [
      'Wear safety goggles, heat-resistant gloves, and a lab coat.',
      'Weigh a clean, dry porcelain crucible with its lid. Record this mass as m1.',
      'Add about 2.00 to 3.00 grams of Calcium Carbonate powder to the crucible. Weigh with lid and record as m2.',
      'Place the crucible on a clay pipe triangle set on a tripod stand over a Bunsen burner.',
      'Adjust the Bunsen burner to a hot, non-luminous blue flame. Heat the crucible strongly for 15-20 minutes.',
      'Turn off the burner and use clean crucible tongs to transfer the crucible and lid to a desiccator to cool.',
      'Once cooled to room temperature (about 10 mins), weigh the crucible, lid, and residue. Record as m3.',
      'Heat the crucible strongly again for 5 minutes, cool, and re-weigh. Repeat until mass is constant within 0.005 g.',
      'Optionally test the residue: add a few drops of water (highly exothermic reaction forming Ca(OH)2) and test with red litmus paper (turns blue).'
    ],
    precautions: [
      'Crucible and metal components will become extremely hot (up to 900°C). Use only steel crucible tongs to handle.',
      'Never place a hot crucible directly onto a cold benchtop; it may shatter due to thermal shock.',
      'Calcium oxide residue (quicklime) is corrosive and reacts vigorously with moisture. Do not inhale dust or touch directly.'
    ],
    isCustom: false
  },
  {
    title: 'Single Displacement: Iron and Copper(II) Sulfate',
    description: 'Observe the displacement reaction between metallic iron and aqueous copper(II) sulfate. Measure the mass changes to calculate theoretical, actual, and percentage yield of precipitated copper metal.',
    reactants: ['Fe', 'CuSO4'],
    products: ['FeSO4', 'Cu'],
    category: 'Reaction-Based Experiments',
    analysisType: 'yield',
    steps: [
      'Wear safety goggles, lab coat, and protective gloves.',
      'Measure 50.0 mL of 0.5 M Copper(II) Sulfate (CuSO4) solution and pour it into a 150 mL beaker.',
      'Take an iron nail or steel wool sample. Use sandpaper to scrub away any oxide layers until metallic grey.',
      'Weigh the cleaned iron nail on a digital balance. Record this initial mass as m_Fe_initial.',
      'Record the initial temperature of the CuSO4 solution using a thermometer.',
      'Gently immerse the iron sample into the copper sulfate solution. Set a timer for 20 minutes.',
      'Observe the blue solution fade to light green, while a spongy reddish-brown layer of copper deposits on the iron.',
      'Record the maximum temperature reached during the reaction (verifying it is exothermic).',
      'Carefully scrape the copper precipitate off the iron nail into the beaker. Remove the nail, rinse it with distilled water, dry it completely, and weigh it to determine iron mass loss.',
      'Filter the copper precipitate from the solution using a pre-weighed filter paper.',
      'Rinse the copper with distilled water, then wash with a small volume of acetone or ethanol to speed up drying.',
      'Dry the precipitate in a drying oven at 80°C for 15 minutes.',
      'Allow the product to cool, then weigh the filter paper + copper to find the actual yield of Copper.'
    ],
    precautions: [
      'Copper(II) Sulfate is toxic if ingested, causes eye/skin irritation, and is highly hazardous to aquatic life.',
      'Dispose of the waste copper solutions in the designated heavy metal waste container, never pour down the drain.',
      'Acetone used for washing is highly flammable. Keep away from Bunsen burners or open flames.'
    ],
    isCustom: false
  },
  {
    title: 'Gravimetric Analysis of Barium Sulfate',
    description: 'Perform a quantitative precipitation analysis of barium ions. React barium chloride with sodium sulfate to form insoluble barium sulfate, filter, dry, and weigh the precipitate to determine barium concentration.',
    reactants: ['BaCl2', 'Na2SO4'],
    products: ['BaSO4', 'NaCl'],
    category: 'Quantitative Analysis',
    analysisType: 'gravimetric',
    steps: [
      'Wear lab coat, safety goggles, and gloves. Work in a well-ventilated laboratory area.',
      'Pipette exactly 25.0 mL of the unknown concentration Barium Chloride (BaCl2) solution into a 250 mL beaker.',
      'Add 5.0 mL of dilute Hydrochloric Acid (HCl) to acidify the solution and prevent other unwanted precipitates.',
      'Heat the acidified BaCl2 solution on a hot plate to near-boiling (around 90°C).',
      'In a separate beaker, heat 50 mL of Sodium Sulfate (Na2SO4) solution to a similar temperature.',
      'Slowly add the warm Na2SO4 solution into the hot BaCl2 solution while stirring continuously. A thick white precipitate forms immediately.',
      'Digest the precipitate: Keep the beaker on the warm hot plate (do not boil) for 30 minutes to facilitate crystal growth.',
      'Weigh a sheet of ashless filter paper. Record this mass as m_paper.',
      'Filter the warm mixture, ensuring all precipitate is transferred onto the filter paper. Wash the precipitate multiple times with hot distilled water to remove chloride ions.',
      'Carefully place the filter paper with precipitate in a drying oven at 105°C for 20-30 minutes.',
      'Cool in a desiccator, then weigh the dry filter paper + BaSO4 precipitate. Record this total mass as m_total.'
    ],
    precautions: [
      'Barium Chloride (BaCl2) is highly toxic if swallowed. Handle with extreme care. Wash hands immediately after handling.',
      'Use heat-resistant gloves when handling hot beakers from the hot plate.',
      'Ensure the filtrate is checked for completeness of precipitation by adding a drop of Na2SO4. If cloudy, add more.'
    ],
    isCustom: false
  },
  {
    title: 'Qualitative Analysis of Salt (Fe³⁺ & Cl⁻)',
    description: 'Identify the presence of Iron(III) cations and Chloride anions in an unknown inorganic salt sample through qualitative precipitation and colorization tests.',
    reactants: ['FeCl3', 'NaOH', 'AgNO3'],
    products: ['Fe(OH)3', 'AgCl'],
    category: 'Qualitative Analysis',
    analysisType: 'custom',
    steps: [
      'Put on proper protective gear: safety goggles, lab coat, and chemical-resistant gloves.',
      'Dissolve a small spatula measure of the unknown salt sample in 10 mL of distilled water to prepare the clear test solution.',
      'Divide the test solution equally into two test tubes: Test Tube A and Test Tube B.',
      'To Test Tube A, add 3-4 drops of Sodium Hydroxide (NaOH) solution. Observe the instant formation of a reddish-brown, gelatinous precipitate, indicating Iron(III) (Fe³⁺) cations.',
      'To Test Tube B, add 3-4 drops of Silver Nitrate (AgNO3) solution. Observe the instant formation of a thick white precipitate, indicating Chloride (Cl⁻) anions.',
      'To confirm the chloride test, verify that the white precipitate dissolves upon adding dilute ammonia solution.'
    ],
    precautions: [
      'Silver Nitrate causes dark stains on skin and clothing and is highly corrosive. Handle with gloves and care.',
      'Sodium Hydroxide is corrosive. Avoid skin contact.',
      'Dispose of chemical residues in the inorganic chemical waste container.'
    ],
    isCustom: false
  },
  {
    title: 'Flame Test Identification of Metal Cations',
    description: 'Perform platinum wire flame tests on different chloride salts to identify cations by their characteristic atomic emission spectrum color.',
    reactants: ['NaCl', 'KCl', 'CaCl2', 'CuSO4'],
    products: [],
    category: 'Qualitative Analysis',
    analysisType: 'custom',
    steps: [
      'Wear safety goggles and a lab coat. Conduct this experiment near Bunsen burners in a ventilated area.',
      'Clean a platinum or nichrome loop wire by dipping it in concentrated hydrochloric acid and heating it in the Bunsen flame until no color is produced.',
      'Dip the clean loop wire into a small sample of Sodium Chloride (NaCl). Place the loop in the non-luminous burner flame and observe the intense yellow color.',
      'Clean the wire again, then test Potassium Chloride (KCl) and observe the pale violet/lilac flame.',
      'Clean the wire and test Calcium Chloride (CaCl2) to observe the brick-red flame color.',
      'Clean the wire and test Copper(II) Sulfate (CuSO4) to observe the brilliant green-blue flame.'
    ],
    precautions: [
      'Concentrated Hydrochloric Acid is highly corrosive and fumes heavily. Handle inside a fume hood if possible.',
      'The burner flame is extremely hot. Keep hair tied back and keep flammables away from the bench.'
    ],
    isCustom: false
  },
  {
    title: 'Synthesis of Ethyl Acetate (Esterification)',
    description: 'Synthesize ethyl acetate by heating ethanol and acetic acid under reflux in the presence of a sulfuric acid catalyst, and perform yield calculations.',
    reactants: ['C2H5OH', 'CH3COOH', 'H2SO4'],
    products: ['CH3COOC2H5', 'H2O'],
    category: 'Synthesis Experiments',
    analysisType: 'yield',
    steps: [
      'Wear safety goggles, protective gloves, and a lab coat. Set up reflux apparatus inside a fume hood.',
      'Add 15.0 mL of absolute ethanol and 12.0 mL of glacial acetic acid into a round-bottom flask.',
      'Slowly add 2.0 mL of concentrated sulfuric acid catalyst while swirling. Add 2-3 boiling chips.',
      'Connect the flask to a water-cooled condenser and reflux the mixture gently on a heating mantle for 25 minutes.',
      'Cool the mixture, then transfer it to a simple distillation setup to collect crude ethyl acetate boiling between 70°C and 80°C.',
      'Wash the distillate with sodium carbonate solution in a separating funnel to remove residual acid, discarding the aqueous layer.',
      'Dry the organic ester product over anhydrous magnesium sulfate, filter, and weigh the final clear liquid to calculate percentage yield.'
    ],
    precautions: [
      'Glacial acetic acid and concentrated sulfuric acid are highly corrosive and cause severe chemical burns.',
      'Ethanol and Ethyl Acetate are volatile and highly flammable. Never heat using an open flame; use a heating mantle.'
    ],
    isCustom: false
  },
  {
    title: 'Preparation of Soap (Saponification)',
    description: 'Synthesize solid soap by performing alkaline hydrolysis of vegetable oil with sodium hydroxide, and separate the product using salting-out precipitation.',
    reactants: ['NaOH', 'NaCl'],
    products: [],
    category: 'Synthesis Experiments',
    analysisType: 'yield',
    steps: [
      'Wear safety goggles, gloves, and a lab coat.',
      'Measure 15.0 grams of vegetable oil (or coconut oil) into a 150 mL beaker.',
      'Prepare a NaOH solution by dissolving 5.0 grams of NaOH pellets in 15 mL of water (highly exothermic reaction).',
      'Add the NaOH solution to the vegetable oil. Heat the mixture gently on a hot plate while stirring continuously for 20 minutes until a thick paste forms.',
      'To precipitate (salt-out) the soap, add 50 mL of saturated Sodium Chloride (NaCl) solution and stir well.',
      'Filter the precipitated soap solid through vacuum filtration or cheesecloth. Wash with ice-cold water.',
      'Press the soap cake to remove excess liquid, allow it to dry in an oven, and record its dry mass.'
    ],
    precautions: [
      'Sodium Hydroxide (caustic soda) pellets and solution are highly corrosive. Avoid skin contact; if touched, flush with cold water immediately.',
      'The hot alkaline oil mixture may splutter during heating. Stir gently and do not overheat.'
    ],
    isCustom: false
  },
  {
    title: 'Electrolysis of Water',
    description: 'Decompose water molecules into gaseous hydrogen and oxygen using electrical currents, and verify the volumetric ratio (H2 : O2 = 2:1) of the evolved products.',
    reactants: ['H2O', 'H2SO4'],
    products: ['H2', 'O2'],
    category: 'Electrochemistry Experiments',
    analysisType: 'custom',
    steps: [
      'Put on safety goggles and gloves.',
      'Fill a Hoffman electrolysis apparatus (or beaker setup with inverted test tubes) with water acidified with 2-3 mL of dilute H2SO4 to improve electrical conductivity.',
      'Insert inert platinum or carbon electrodes into the tube openings.',
      'Connect the electrodes to a 9V DC battery power source using alligator clips.',
      'Observe rapid bubble evolution at both electrodes. Note that gas accumulates twice as fast at the cathode (negative electrode) compared to the anode (positive electrode).',
      'Let the reaction run for 10-15 minutes, then measure the volumes of gases collected in the tubes.',
      'Perform gas identification: test the cathode gas with a burning splint (pop sound confirms hydrogen) and the anode gas with a glowing splint (re-ignites confirms oxygen).'
    ],
    precautions: [
      'Hydrogen gas evolved is highly flammable. Keep all open flames away from the collection apparatus except during the flame test.',
      'Ensure battery terminals do not short circuit.'
    ],
    isCustom: false
  },
  {
    title: 'Construction of a Galvanic Cell (Zn-Cu)',
    description: 'Assemble a Zinc-Copper (Daniell) galvanic cell, establish an electrical circuit using a salt bridge, and measure the electrochemical cell potential.',
    reactants: ['Zn', 'CuSO4', 'ZnSO4'],
    products: ['Cu', 'ZnSO4'],
    category: 'Electrochemistry Experiments',
    analysisType: 'custom',
    steps: [
      'Wear standard safety goggles, lab coat, and gloves.',
      'Fill Beaker A with 50 mL of 1.0 M Zinc Sulfate (ZnSO4) solution and Beaker B with 50 mL of 1.0 M Copper(II) Sulfate (CuSO4) solution.',
      'Polish a zinc metal strip and a copper metal strip with sandpaper until clean and shiny.',
      'Place the zinc strip (anode) in the ZnSO4 solution, and the copper strip (cathode) in the CuSO4 solution.',
      'Prepare a salt bridge by soaking a U-tube (or a strip of filter paper) in saturated Potassium Chloride (KCl) solution.',
      'Invert the salt bridge so its ends submerge in both beakers. This completes the internal circuit.',
      'Connect the Zn and Cu strips to a digital voltmeter using alligator clips. Measure and record the cell voltage (standard value is approx. 1.10 Volts).'
    ],
    precautions: [
      'Zinc Sulfate and Copper Sulfate are toxic; do not ingest. Dispose of solutions in the inorganic chemical waste container.',
      'Ensure metal contacts are clean and electrodes do not touch the salt bridge directly to prevent side reactions.'
    ],
    isCustom: false
  }
]

async function seedDatabase() {
  try {
    console.log('Connecting to MongoDB at:', mongoUri)
    await mongoose.connect(mongoUri)
    console.log('Connection established. Preparing seed...')

    // Clear old data
    await Chemical.deleteMany({})
    console.log('Successfully cleared existing Chemical collection.')
    await Reaction.deleteMany({})
    console.log('Successfully cleared existing Reaction collection.')
    await Experiment.deleteMany({})
    console.log('Successfully cleared existing Experiment collection.')

    // Insert new data
    const insertedChemicals = await Chemical.insertMany(sampleChemicals)
    console.log(`Seeded ${insertedChemicals.length} chemicals successfully.`)

    const insertedReactions = await Reaction.insertMany(sampleReactions)
    console.log(`Seeded ${insertedReactions.length} reactions successfully.`)

    const insertedExperiments = await Experiment.insertMany(sampleExperiments)
    console.log(`Seeded ${insertedExperiments.length} experiments successfully.`)

    await mongoose.disconnect()
    console.log('MongoDB disconnected. Seeding task completed.')
  } catch (error) {
    console.error('Failed seeding database:', error)
    process.exit(1)
  }
}

export async function seedIfNeeded() {
  try {
    const chemCount = await Chemical.countDocuments()
    const reactCount = await Reaction.countDocuments()
    const expCount = await Experiment.countDocuments()

    if (chemCount === 0) {
      console.log('💡 Chemical collection is empty. Auto-seeding chemicals...')
      await Chemical.insertMany(sampleChemicals)
      console.log('✅ Seeded chemicals successfully.')
    }
    
    if (reactCount === 0) {
      console.log('💡 Reaction collection is empty. Auto-seeding reactions...')
      await Reaction.insertMany(sampleReactions)
      console.log('✅ Seeded reactions successfully.')
    }

    if (expCount === 0) {
      console.log('💡 Experiment collection is empty. Auto-seeding experiments...')
      await Experiment.insertMany(sampleExperiments)
      console.log('✅ Seeded experiments successfully.')
    }
  } catch (error) {
    console.error('❌ Failed auto-seeding database:', error)
  }
}

// Only run automatically if executed directly as a standalone script
import { fileURLToPath } from 'url'
import path from 'path'
const nodePath = process.argv[1]
if (nodePath) {
  const currentFilePath = fileURLToPath(import.meta.url)
  const isDirectRun = path.resolve(nodePath) === path.resolve(currentFilePath)
  if (isDirectRun) {
    seedDatabase()
  }
}
