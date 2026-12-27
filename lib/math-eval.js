/**
 * Safe mathematical expression parser and equivalence evaluator.
 *
 * Replaces legacy `jsDeriv.js` with a zero-`eval` recursive-descent parser
 * that handles plain math syntax as well as GeoGebra JLM / LaTeX output.
 */

const CONSTANTS = Object.freeze({
  pi: Math.PI,
  e: Math.E,
});

const FUNCTIONS = Object.freeze({
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  sec: (x) => 1 / Math.cos(x),
  csc: (x) => 1 / Math.sin(x),
  cosec: (x) => 1 / Math.sin(x),
  cot: (x) => 1 / Math.tan(x),
  asin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  sqrt: (x) => Math.sqrt(x),
  abs: (x) => Math.abs(x),
  ln: (x) => Math.log(x),
  log: (x) => Math.log10(x),
  exp: (x) => Math.exp(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  round: (x) => Math.round(x),
});

/**
 * Replace balanced-brace LaTeX macros such as `\frac{a}{b}` or `\sqrt{a}`.
 *
 * @param {string} input
 * @param {string} commandName
 * @param {number} argCount
 * @param {(...args: string[]) => string} replacer
 * @returns {string}
 */
function replaceLatexMacro(input, commandName, argCount, replacer) {
  const token = `\\${commandName}`;
  let text = input;
  let searchFrom = 0;

  while (true) {
    const idx = text.indexOf(token, searchFrom);
    if (idx === -1) break;

    let cursor = idx + token.length;
    const args = [];
    let matched = true;

    for (let a = 0; a < argCount; a += 1) {
      while (cursor < text.length && text[cursor] === ' ') cursor += 1;
      if (text[cursor] !== '{') {
        matched = false;
        break;
      }
      let depth = 0;
      const start = cursor + 1;
      let end = -1;
      for (let i = cursor; i < text.length; i += 1) {
        if (text[i] === '{') depth += 1;
        else if (text[i] === '}') {
          depth -= 1;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }
      if (end === -1) {
        matched = false;
        break;
      }
      args.push(text.slice(start, end));
      cursor = end + 1;
    }

    if (!matched) {
      searchFrom = idx + token.length;
      continue;
    }

    const replacement = replacer(...args);
    text = text.slice(0, idx) + replacement + text.slice(cursor);
    searchFrom = idx + replacement.length;
  }

  return text;
}

/**
 * Normalize raw plain text, GeoGebra JLM `content`, or LaTeX into a clean
 * expression string ready for tokenization.
 *
 * @param {unknown} raw
 * @param {{ stripDegrees?: boolean }} [options]
 * @returns {string}
 */
export function normalizeMathInput(raw, { stripDegrees = false } = {}) {
  let s = String(raw ?? '').trim();
  if (!s) return '';

  // Remove LaTeX spacing/sizing wrappers
  s = s
    .replace(/\\left\s*/g, '')
    .replace(/\\right\s*/g, '')
    .replace(/\\nbsp/g, ' ')
    .replace(/\\[,;:!]/g, ' ')
    .replace(/\\text\{([^}]*)\}/g, '$1');

  // Degree notation (strip if expected answer is a degree measure)
  if (stripDegrees) {
    s = s
      .replace(/\^\s*\{\s*\\circ\s*\}/g, '')
      .replace(/\^\s*\\circ/g, '')
      .replace(/\\circ/g, '')
      .replace(/°/g, '')
      .replace(/\bdeg(?:rees?)?\b/gi, '');
  }

  // Convert LaTeX \frac{a}{b} and \sqrt{a} iteratively (handles nesting)
  for (let pass = 0; pass < 6; pass += 1) {
    const prev = s;
    s = replaceLatexMacro(s, 'frac', 2, (num, den) => `((${num})/(${den}))`);
    s = replaceLatexMacro(s, 'dfrac', 2, (num, den) => `((${num})/(${den}))`);
    s = replaceLatexMacro(s, 'sqrt', 1, (rad) => `sqrt(${rad})`);
    if (s === prev) break;
  }

  // Common LaTeX and Unicode math operators/symbols
  s = s
    .replace(/\\times/g, '*')
    .replace(/\\cdot/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pi\b/g, ' pi ')
    .replace(/\\(sin|cos|tan|sec|csc|cosec|cot|asin|acos|atan|ln|log|exp|abs)\b/g, '$1')
    .replace(/[−–—]/g, '-')
    .replace(/[×·∗]/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, ' pi ')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁵/g, '^5')
    .replace(/⁶/g, '^6')
    .replace(/⁷/g, '^7')
    .replace(/⁸/g, '^8')
    .replace(/⁹/g, '^9')
    .replace(/ⁿ/g, '^n')
    .replace(/\{/g, '(')
    .replace(/\}/g, ')')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')');

  // Allow optional LHS prefix such as "x = 64", "y' = 6x", "f'(x) = 6x", "dy/dx = 6x", "u_n = 3n+1"
  s = s.replace(/^(?:(?:d[a-zA-Z]\s*\/\s*d[a-zA-Z])|(?:[a-zA-Z]'\s*\([a-zA-Z]\))|(?:[a-zA-Z]')|(?:[a-zA-Z](?:_[a-zA-Z0-9]+)?))\s*=\s*/, '');

  return s.trim();
}

/**
 * Tokenize a normalized mathematical expression.
 *
 * @param {string} expr
 * @returns {Array<{ type: string, value: string }>}
 */
function tokenize(expr) {
  const tokens = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Number (digits, optional decimal, optional scientific notation)
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(expr[i + 1] ?? ''))) {
      let start = i;
      while (i < expr.length && /[0-9.]/.test(expr[i])) i += 1;
      if ((expr[i] === 'e' || expr[i] === 'E') && /[0-9+-]/.test(expr[i + 1] ?? '')) {
        i += 1;
        if (expr[i] === '+' || expr[i] === '-') i += 1;
        while (i < expr.length && /[0-9]/.test(expr[i])) i += 1;
      }
      const rawNum = expr.slice(start, i);
      if (Number.isNaN(Number(rawNum))) {
        throw new SyntaxError(`Invalid number "${rawNum}"`);
      }
      tokens.push({ type: 'number', value: rawNum });
      continue;
    }

    // Identifier (function name, constant, or variable)
    if (/[a-zA-Z_]/.test(ch)) {
      let start = i;
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) i += 1;
      const ident = expr.slice(start, i);
      const lower = ident.toLowerCase();

      if (Object.prototype.hasOwnProperty.call(FUNCTIONS, lower) || Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
        tokens.push({ type: 'ident', value: lower });
      } else if (ident.length > 1 && /^[a-zA-Z]+$/.test(ident)) {
        // Split multi-letter variable runs like "xy" into implicit product "x * y"
        for (const letter of ident) {
          tokens.push({ type: 'ident', value: letter });
        }
      } else {
        tokens.push({ type: 'ident', value: ident });
      }
      continue;
    }

    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(' || ch === ')') {
      tokens.push({ type: ch === '(' ? 'lparen' : 'rparen', value: ch });
      i += 1;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma', value: ch });
      i += 1;
      continue;
    }

    throw new SyntaxError(`Unexpected character "${ch}"`);
  }

  // Insert implicit multiplication tokens where mathematically implied:
  // 2x -> 2 * x, 2(x+1) -> 2 * (x+1), (x+1)(x-1) -> (x+1) * (x-1), x y -> x * y
  const expanded = [];
  for (let idx = 0; idx < tokens.length; idx += 1) {
    const prev = expanded[expanded.length - 1];
    const curr = tokens[idx];
    if (prev) {
      const prevIsValue =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !Object.prototype.hasOwnProperty.call(FUNCTIONS, prev.value));
      const currStartsValue = curr.type === 'ident' || curr.type === 'lparen' || curr.type === 'number';
      if (prevIsValue && currStartsValue) {
        expanded.push({ type: 'op', value: '*', implicit: true });
      }
    }
    expanded.push(curr);
  }

  return expanded;
}

/**
 * Parse a mathematical expression into an AST.
 *
 * @param {string} input
 * @param {{ stripDegrees?: boolean }} [options]
 */
export function parseExpression(input, options = {}) {
  const normalized = normalizeMathInput(input, options);
  if (!normalized) {
    throw new SyntaxError('Expression is empty');
  }
  const tokens = tokenize(normalized);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAddSub() {
    let left = parseMulDiv();
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseMulDiv();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  function parseMulDiv() {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value;
      const right = parseUnary();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  function parseUnary() {
    if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const arg = parseUnary();
      return { type: 'unary', op, arg };
    }
    return parsePower();
  }

  function parsePower() {
    const base = parsePrimary();
    if (peek()?.type === 'op' && peek().value === '^') {
      consume();
      // Right-associative: 2^3^2 = 2^(3^2), and -2^2 = -(2^2)
      const exponent = parseUnary();
      return { type: 'binary', op: '^', left: base, right: exponent };
    }
    return base;
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) {
      throw new SyntaxError('Unexpected end of expression');
    }

    if (tok.type === 'number') {
      consume();
      return { type: 'number', value: Number(tok.value) };
    }

    if (tok.type === 'ident') {
      consume();
      if (Object.prototype.hasOwnProperty.call(FUNCTIONS, tok.value)) {
        let fnPower = null;
        if (peek()?.type === 'op' && peek().value === '^') {
          consume();
          fnPower = parseUnary();
          if (peek()?.implicit && peek().value === '*') {
            consume();
          }
        }
        let arg;
        if (peek()?.type === 'lparen') {
          consume();
          arg = parseAddSub();
          if (peek()?.type !== 'rparen') {
            throw new SyntaxError(`Missing closing parenthesis for ${tok.value}(...)`);
          }
          consume();
        } else {
          // Allow e.g. `sin x` or `sqrt 9`
          arg = parseUnary();
        }
        const callNode = { type: 'call', fn: tok.value, arg };
        return fnPower ? { type: 'binary', op: '^', left: callNode, right: fnPower } : callNode;
      }
      return { type: 'ident', name: tok.value };
    }

    if (tok.type === 'lparen') {
      consume();
      const expr = parseAddSub();
      if (peek()?.type !== 'rparen') {
        throw new SyntaxError('Missing closing parenthesis');
      }
      consume();
      return expr;
    }

    throw new SyntaxError(`Unexpected token "${tok.value}"`);
  }

  const ast = parseAddSub();
  if (pos < tokens.length) {
    throw new SyntaxError(`Unexpected trailing token "${tokens[pos].value}"`);
  }
  return ast;
}

/**
 * Evaluate a parsed AST with optional variable bindings.
 *
 * @param {object} node
 * @param {Record<string, number>} [vars]
 * @returns {number}
 */
export function evalAst(node, vars = {}) {
  switch (node.type) {
    case 'number':
      return node.value;
    case 'ident': {
      if (Object.prototype.hasOwnProperty.call(vars, node.name)) {
        return vars[node.name];
      }
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, node.name)) {
        return CONSTANTS[node.name];
      }
      throw new ReferenceError(`Unknown variable "${node.name}"`);
    }
    case 'unary': {
      const v = evalAst(node.arg, vars);
      return node.op === '-' ? -v : +v;
    }
    case 'binary': {
      const l = evalAst(node.left, vars);
      const r = evalAst(node.right, vars);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          if (r === 0) return Number.NaN;
          return l / r;
        case '^':
          return Math.pow(l, r);
        default:
          throw new Error(`Unsupported operator "${node.op}"`);
      }
    }
    case 'call': {
      const fn = FUNCTIONS[node.fn];
      if (!fn) throw new Error(`Unsupported function "${node.fn}"`);
      return fn(evalAst(node.arg, vars));
    }
    default:
      throw new Error(`Unknown AST node type "${node.type}"`);
  }
}

/**
 * Parse and numerically evaluate an expression string.
 *
 * @param {string} input
 * @param {Record<string, number>} [vars]
 * @param {{ stripDegrees?: boolean }} [options]
 * @returns {number}
 */
export function evaluateExpression(input, vars = {}, options = {}) {
  const ast = parseExpression(input, options);
  const value = evalAst(ast, vars);
  if (!Number.isFinite(value)) {
    throw new RangeError('Expression did not evaluate to a finite number');
  }
  return value;
}

/**
 * Compare two numbers within absolute/relative tolerance.
 *
 * @param {number} a
 * @param {number} b
 * @param {number} [tolerance=1e-6]
 * @returns {boolean}
 */
export function areNumbersEqual(a, b, tolerance = 1e-6) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  const scale = Math.max(1, Math.abs(a), Math.abs(b));
  return Math.abs(a - b) <= tolerance * scale;
}

/**
 * Collect free variable names present in an AST.
 *
 * @param {object} node
 * @param {Set<string>} [out]
 * @returns {Set<string>}
 */
function collectVariables(node, out = new Set()) {
  if (!node) return out;
  if (node.type === 'ident' && !Object.prototype.hasOwnProperty.call(CONSTANTS, node.name)) {
    out.add(node.name);
  } else if (node.type === 'unary' || node.type === 'call') {
    collectVariables(node.arg, out);
  } else if (node.type === 'binary') {
    collectVariables(node.left, out);
    collectVariables(node.right, out);
  }
  return out;
}

const SAMPLE_POINTS = [-7.13, -3.41, -1.73, -0.57, 0.23, 0.61, 1.19, 1.87, 2.53, 4.17, 6.83];

/**
 * Test whether two mathematical expressions are numerically/algebraically equivalent.
 *
 * @param {string} exprA
 * @param {string} exprB
 * @param {{ variables?: string[], tolerance?: number, stripDegrees?: boolean, samplePoints?: number[] }} [options]
 * @returns {boolean}
 */
export function areExpressionsEquivalent(
  exprA,
  exprB,
  { variables, tolerance = 1e-6, stripDegrees = false, samplePoints = SAMPLE_POINTS } = {},
) {
  let astA;
  let astB;
  try {
    astA = parseExpression(exprA, { stripDegrees });
    astB = parseExpression(exprB, { stripDegrees });
  } catch {
    return false;
  }

  const varSet = new Set(variables ?? []);
  for (const v of collectVariables(astA)) varSet.add(v);
  for (const v of collectVariables(astB)) varSet.add(v);
  const varList = Array.from(varSet);

  if (varList.length === 0) {
    const valA = evalAst(astA);
    const valB = evalAst(astB);
    return areNumbersEqual(valA, valB, tolerance);
  }

  let validSamples = 0;
  for (let s = 0; s < samplePoints.length; s += 1) {
    const bindings = {};
    for (let vIdx = 0; vIdx < varList.length; vIdx += 1) {
      bindings[varList[vIdx]] = samplePoints[(s + vIdx * 2) % samplePoints.length] + vIdx * 0.19;
    }
    const valA = evalAst(astA, bindings);
    const valB = evalAst(astB, bindings);
    if (!Number.isFinite(valA) && !Number.isFinite(valB)) {
      continue;
    }
    if (!areNumbersEqual(valA, valB, tolerance)) {
      return false;
    }
    validSamples += 1;
  }

  return validSamples > 0;
}

/**
 * Validate and grade a user's numeric/formula answer against an expected value.
 *
 * @param {unknown} userInput
 * @param {number} expectedValue
 * @param {{ tolerance?: number, stripDegrees?: boolean }} [options]
 */
export function checkNumericAnswer(
  userInput,
  expectedValue,
  { tolerance = 1e-6, stripDegrees = false } = {},
) {
  const normalized = normalizeMathInput(userInput, { stripDegrees });
  if (!normalized) {
    return {
      valid: false,
      correct: false,
      numericValue: null,
      normalized,
      error: 'Please enter a number.',
    };
  }
  try {
    const numericValue = evaluateExpression(normalized);
    const correct = areNumbersEqual(numericValue, expectedValue, tolerance);
    return {
      valid: true,
      correct,
      numericValue,
      normalized,
      error: null,
    };
  } catch (err) {
    return {
      valid: false,
      correct: false,
      numericValue: null,
      normalized,
      error: err instanceof Error ? err.message : 'Could not understand that expression.',
    };
  }
}
