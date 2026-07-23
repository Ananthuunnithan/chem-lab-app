class Fraction {
  constructor(num, den = 1) {
    if (den === 0) {
      throw new Error('Denominator cannot be zero.');
    }
    if (den < 0) {
      num = -num;
      den = -den;
    }
    const g = Fraction.gcd(Math.abs(num), den);
    this.num = g === 0 ? 0 : num / g;
    this.den = g === 0 ? 1 : den / g;
  }

  static gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      let t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  add(other) {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  sub(other) {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  mul(other) {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  div(other) {
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  isZero() {
    return this.num === 0;
  }

  neg() {
    return new Fraction(-this.num, this.den);
  }
}

// Function to find the least common multiple of a list of numbers
function lcm(a, b) {
  if (a === 0 || b === 0) return 0;
  return Math.abs(a * b) / Fraction.gcd(a, b);
}

// Helper to clean formula string by removing leading user-defined coefficients
export function cleanFormula(term) {
  term = term.trim();
  // Strip leading coefficients like "2 H2O" -> "H2O" or "10CO2" -> "CO2"
  const match = term.match(/^([0-9\s]+)(.*)$/);
  if (match && match[2].trim() !== '') {
    return match[2].trim();
  }
  return term;
}

// Recursive-descent parser for chemical formulas (e.g. H2O, Ca(OH)2, Fe3(PO4)2)
export function parseFormula(formula) {
  const counts = {};
  let i = 0;

  function parse() {
    const subCounts = {};
    while (i < formula.length) {
      const char = formula[i];
      if (char === '(') {
        i++; // skip '('
        const inner = parse();
        // Expect ')' followed by optional count multiplier
        if (formula[i] === ')') {
          i++; // skip ')'
          let numStr = '';
          while (i < formula.length && /[0-9]/.test(formula[i])) {
            numStr += formula[i];
            i++;
          }
          const multiplier = numStr ? parseInt(numStr, 10) : 1;
          for (const [elem, count] of Object.entries(inner)) {
            subCounts[elem] = (subCounts[elem] || 0) + count * multiplier;
          }
        }
      } else if (char === ')') {
        break; // Return and let caller process closing parenthesis multiplier
      } else if (/[A-Z]/.test(char)) {
        let elem = char;
        i++;
        if (i < formula.length && /[a-z]/.test(formula[i])) {
          elem += formula[i];
          i++;
        }
        let numStr = '';
        while (i < formula.length && /[0-9]/.test(formula[i])) {
          numStr += formula[i];
          i++;
        }
        const count = numStr ? parseInt(numStr, 10) : 1;
        subCounts[elem] = (subCounts[elem] || 0) + count;
      } else {
        // Skip spaces or unknown symbols
        i++;
      }
    }
    return subCounts;
  }

  const parsed = parse();
  // Clean up element count mappings (merge back to main)
  for (const [elem, count] of Object.entries(parsed)) {
    counts[elem] = (counts[elem] || 0) + count;
  }
  return counts;
}

/**
 * Main Balancer Function
 * Expects expression of the form: "reactant1 + reactant2 -> product1 + product2"
 * Returns object with:
 * - success (bool)
 * - balancedEquation (string)
 * - coefficients (array of numbers)
 * - error (string if failed)
 * - reactantsCount (array of chemical element balances)
 * - productsCount (array of chemical element balances)
 */
export function balanceEquation(equationStr) {
  try {
    const arrow = equationStr.includes('->') ? '->' : equationStr.includes('=') ? '=' : '';
    if (!arrow) {
      return { success: false, error: 'Equation must contain an arrow ("->") or equals ("=") sign.' };
    }

    const parts = equationStr.split(arrow);
    if (parts.length !== 2) {
      return { success: false, error: 'Invalid equation format.' };
    }

    const reactantsRaw = parts[0].split('+').map(t => t.trim()).filter(Boolean);
    const productsRaw = parts[1].split('+').map(t => t.trim()).filter(Boolean);

    if (reactantsRaw.length === 0 || productsRaw.length === 0) {
      return { success: false, error: 'Must have at least one reactant and one product.' };
    }

    const reactantsClean = reactantsRaw.map(cleanFormula);
    const productsClean = productsRaw.map(cleanFormula);

    const allCompounds = [...reactantsClean, ...productsClean];
    const numReactants = reactantsClean.length;
    const numProducts = productsClean.length;
    const numCompounds = allCompounds.length;

    // Parse all chemical formulas and list unique elements
    const compoundParses = allCompounds.map(parseFormula);
    const uniqueElements = Array.from(new Set(compoundParses.flatMap(Object.keys)));

    if (uniqueElements.length === 0) {
      return { success: false, error: 'Could not detect any chemical elements in the equation.' };
    }

    // Build the system matrix A: Rows = Elements, Columns = Compounds
    // For reactants, entry is count. For products, entry is -count.
    const A = [];
    for (let r = 0; r < uniqueElements.length; r++) {
      const element = uniqueElements[r];
      const row = [];
      for (let c = 0; c < numCompounds; c++) {
        const parsed = compoundParses[c];
        const count = parsed[element] || 0;
        const val = c < numReactants ? count : -count;
        row.push(new Fraction(val));
      }
      A.push(row);
    }

    const R = A.length;
    const C = numCompounds;

    // Perform Gaussian Elimination (Reduced Row Echelon Form)
    let lead = 0;
    const pivotCols = [];
    for (let r = 0; r < R; r++) {
      if (lead >= C) break;
      let i = r;
      while (A[i][lead].isZero()) {
        i++;
        if (i === R) {
          i = r;
          lead++;
          if (lead === C) break;
        }
      }
      if (lead === C) break;

      // Swap rows
      const temp = A[r];
      A[r] = A[i];
      A[i] = temp;

      // Normalize row r
      const lv = A[r][lead];
      for (let c = 0; c < C; c++) {
        A[r][c] = A[r][c].div(lv);
      }

      // Eliminate other rows
      for (let i2 = 0; i2 < R; i2++) {
        if (i2 !== r) {
          const lv2 = A[i2][lead];
          for (let c = 0; c < C; c++) {
            A[i2][c] = A[i2][c].sub(lv2.mul(A[r][c]));
          }
        }
      }
      pivotCols.push(lead);
      lead++;
    }

    // We need to find a basis for the null space.
    // If the system has full rank (rank == C), the only solution is trivial (all zeroes).
    // Usually, we have at least one free variable.
    const freeCols = [];
    for (let c = 0; c < C; c++) {
      if (!pivotCols.includes(c)) {
        freeCols.push(c);
      }
    }

    if (freeCols.length === 0) {
      return { success: false, error: 'This chemical equation cannot be balanced.' };
    }

    // Solve using the free variables. We set all free variables to 1.
    // In typical chemical equations, we have exactly 1 free variable.
    const solution = Array(C).fill(null).map(() => new Fraction(0));
    for (const free of freeCols) {
      solution[free] = new Fraction(1);
    }

    // Solve for pivot variables
    for (let r = 0; r < pivotCols.length; r++) {
      const p = pivotCols[r];
      let sum = new Fraction(0);
      for (const free of freeCols) {
        sum = sum.add(A[r][free].mul(solution[free]));
      }
      solution[p] = sum.neg();
    }

    // If any coefficient is <= 0, the equation cannot be balanced as written (requires reverse reaction or is impossible)
    if (solution.some(f => f.num <= 0)) {
      return { success: false, error: 'This chemical equation cannot be balanced as written. Verify the elements/formulas.' };
    }

    // Scale solution to clear denominators (find LCM of all denominators)
    let scale = 1;
    for (const f of solution) {
      scale = lcm(scale, f.den);
    }

    const intCoefficients = solution.map(f => (f.num * scale) / f.den);

    // Build the balanced string equation
    const reactantsBalanced = reactantsClean.map((formula, idx) => {
      const coeff = intCoefficients[idx];
      return `${coeff === 1 ? '' : coeff} ${formula}`;
    }).join(' + ');

    const productsBalanced = productsClean.map((formula, idx) => {
      const coeff = intCoefficients[numReactants + idx];
      return `${coeff === 1 ? '' : coeff} ${formula}`;
    }).join(' + ');

    const balancedEquation = `${reactantsBalanced} -> ${productsBalanced}`;

    // Verify atom counts for both sides
    const reactantsAtomCounts = {};
    const productsAtomCounts = {};

    reactantsClean.forEach((formula, idx) => {
      const coeff = intCoefficients[idx];
      const parsed = compoundParses[idx];
      for (const [elem, count] of Object.entries(parsed)) {
        reactantsAtomCounts[elem] = (reactantsAtomCounts[elem] || 0) + count * coeff;
      }
    });

    productsClean.forEach((formula, idx) => {
      const coeff = intCoefficients[numReactants + idx];
      const parsed = compoundParses[numReactants + idx];
      for (const [elem, count] of Object.entries(parsed)) {
        productsAtomCounts[elem] = (productsAtomCounts[elem] || 0) + count * coeff;
      }
    });

    return {
      success: true,
      balancedEquation,
      coefficients: intCoefficients,
      reactants: reactantsClean,
      products: productsClean,
      reactantsAtomCounts,
      productsAtomCounts
    };
  } catch (err) {
    console.error('Error during equation balancing:', err);
    return { success: false, error: 'An unexpected balancing error occurred. Please check your syntax.' };
  }
}
