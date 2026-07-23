import mongoose from 'mongoose'
import dotenv from 'dotenv'
import Chemical from './models/Chemical.js'
import Reaction from './models/Reaction.js'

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
    uses: ['Food preservation', 'Saline solutions', 'Ice melting agent', 'Chemical industry feedback']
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

    // Insert new data
    const insertedChemicals = await Chemical.insertMany(sampleChemicals)
    console.log(`Seeded ${insertedChemicals.length} chemicals successfully.`)

    const insertedReactions = await Reaction.insertMany(sampleReactions)
    console.log(`Seeded ${insertedReactions.length} reactions successfully.`)

    await mongoose.disconnect()
    console.log('MongoDB disconnected. Seeding task completed.')
  } catch (error) {
    console.error('Failed seeding database:', error)
    process.exit(1)
  }
}

seedDatabase()
