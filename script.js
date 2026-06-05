/* =============================================
   JAVASCRIPT FUNDAMENTALS COVERED:
   - Variables (const, let)
   - Functions & Arrow Functions
   - DOM Selection & Manipulation
   - Event Listeners & Event Delegation
   - Keyboard Events
   - Objects & Arrays
   - Conditionals (if/else, switch)
   - Template Literals
   - Error Handling (try/catch)
   - Math object
   - Number formatting
   - State Management pattern
============================================= */


/* =============================================
   1. STATE OBJECT
   Central source of truth for the calculator.
   All data lives here — never scattered in the DOM.
============================================= */
let state = {
  current:     '0',     // The number currently shown on display
  expression:  '',      // The expression string (e.g. "12 + 5")
  operator:    null,    // The pending operator (+, −, ×, ÷)
  operand:     null,    // The number stored before the operator
  shouldReset: false,   // If true, next digit clears display first
  memory:      0,       // Memory register value
  hasMemory:   false,   // Whether memory has been set
};


/* =============================================
   2. DOM SELECTIONS
   Cache references to HTML elements.
   querySelector / getElementById
============================================= */
const displayEl    = document.getElementById('display');
const expressionEl = document.getElementById('expression');
const historyList  = document.getElementById('historyList');
const historyEmpty = document.getElementById('historyEmpty');
const memBadge     = document.getElementById('memBadge');


/* =============================================
   3. DISPLAY UPDATE
   Reads from state and updates the DOM.
   Also handles number formatting.
============================================= */
function updateDisplay(value) {
  let display = value;

  // Format valid numbers (not error strings)
  if (!isNaN(parseFloat(value)) && isFinite(value)) {
    const num = parseFloat(value);

    // Scientific notation for very large or very small numbers
    if (Math.abs(num) >= 1e12 || (Math.abs(num) < 1e-6 && num !== 0)) {
      display = num.toExponential(4);
    } else {
      // Add comma separators: 1000000 → 1,000,000
      const parts = value.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      display = parts.join('.');
    }
  }

  // Update the DOM text
  displayEl.textContent = display;

  // Dynamically shrink font for long numbers (DOM style manipulation)
  const len = display.length;
  displayEl.style.fontSize = len > 14 ? '22px' : len > 10 ? '30px' : '';

  // Trigger pulse animation:
  // Remove class → force browser reflow → re-add class
  displayEl.classList.remove('pulse');
  void displayEl.offsetWidth;       // Forces reflow (DOM trick)
  displayEl.classList.add('pulse');
}


/* =============================================
   4. CORE CALCULATION
   Takes two numbers and an operator, returns result.
   Uses a switch statement and throws errors for invalid ops.
============================================= */
function calculate(a, op, b) {
  const numA = parseFloat(a);
  const numB = parseFloat(b);

  switch (op) {
    case '+': return numA + numB;
    case '−': return numA - numB;
    case '×': return numA * numB;
    case '÷':
      if (numB === 0) throw new Error('Cannot divide by zero');
      return numA / numB;
    default:
      return numB;
  }
}

// Format result: fix floating-point errors (0.1+0.2 = 0.30000000000004)
function formatResult(num) {
  const rounded = parseFloat(num.toPrecision(12));
  return String(rounded);
}


/* =============================================
   5. INPUT HANDLERS
   Each function handles one type of user input.
============================================= */

// --- Digit / Decimal input ---
function inputDigit(digit) {
  if (state.shouldReset) {
    // Start fresh after an operator or equals
    state.current     = digit === '.' ? '0.' : digit;
    state.shouldReset = false;
  } else {
    if (digit === '.' && state.current.includes('.')) return; // No double decimal
    if (state.current.replace(/[^0-9]/g, '').length >= 12)   return; // Max 12 digits

    // Replace leading zero OR append digit
    state.current = (state.current === '0' && digit !== '.')
      ? digit
      : state.current + digit;
  }

  updateDisplay(state.current);
}


// --- Operator input (+, −, ×, ÷) ---
function inputOperator(op) {
  // If there's already a pending operator and new input, calculate first (chaining)
  if (state.operator && !state.shouldReset) {
    try {
      const result  = calculate(state.operand, state.operator, state.current);
      state.current = formatResult(result);
      updateDisplay(state.current);
    } catch (e) {
      displayEl.textContent = 'Error';
      state.current = '0';
    }
  }

  // Store current number and operator for later
  state.operand     = state.current;
  state.operator    = op;
  state.shouldReset = true;

  // Update expression display using template literal
  expressionEl.textContent = `${state.operand} ${op}`;
}


// --- Equals ---
function performEquals() {
  if (!state.operator || !state.operand) return;  // Nothing to calculate

  const expr = `${state.operand} ${state.operator} ${state.current}`;

  try {
    const result    = calculate(state.operand, state.operator, state.current);
    const formatted = formatResult(result);

    updateDisplay(formatted);
    addToHistory(expr, formatted);     // Save to history array

    expressionEl.textContent = `${expr} =`;
    state.current     = formatted;
    state.operator    = null;
    state.operand     = null;
    state.shouldReset = true;

  } catch (e) {
    displayEl.textContent = e.message; // Show error message from throw
    state.current     = '0';
    state.shouldReset = true;
  }
}


// --- Clear All (AC) ---
function clearAll() {
  state.current     = '0';
  state.expression  = '';
  state.operator    = null;
  state.operand     = null;
  state.shouldReset = false;
  updateDisplay('0');
  expressionEl.textContent = '';
}


// --- Backspace ---
function handleBackspace() {
  if (state.shouldReset || state.current.length === 1) {
    state.current = '0';
  } else {
    state.current = state.current.slice(0, -1); // Remove last character
  }
  updateDisplay(state.current);
}


// --- Advanced Math Functions (uses Math object) ---
function handleFunction(fn) {
  const num = parseFloat(state.current);
  let result;
  let expr = '';

  try {
    switch (fn) {
      case 'sqrt':
        if (num < 0) throw new Error('Invalid input');
        result = Math.sqrt(num);
        expr   = `√(${num})`;
        break;

      case 'square':
        result = Math.pow(num, 2);
        expr   = `(${num})²`;
        break;

      case 'inverse':
        if (num === 0) throw new Error('Cannot divide by zero');
        result = 1 / num;
        expr   = `1/(${num})`;
        break;

      case 'log':
        if (num <= 0) throw new Error('Invalid input');
        result = Math.log10(num);
        expr   = `log(${num})`;
        break;

      case 'ln':
        if (num <= 0) throw new Error('Invalid input');
        result = Math.log(num);
        expr   = `ln(${num})`;
        break;

      case 'sin':
        result = Math.sin(num * Math.PI / 180); // Convert degrees to radians
        expr   = `sin(${num}°)`;
        break;

      case 'cos':
        result = Math.cos(num * Math.PI / 180);
        expr   = `cos(${num}°)`;
        break;

      default:
        return;
    }

    const formatted = formatResult(result);
    expressionEl.textContent = `${expr} =`;
    state.current     = formatted;
    state.shouldReset = true;
    updateDisplay(formatted);
    addToHistory(expr, formatted);

  } catch (e) {
    displayEl.textContent = e.message;
    state.current     = '0';
    state.shouldReset = true;
  }
}


// --- Memory Operations ---
function handleMemory(action) {
  switch (action) {
    case 'mc':   // Memory Clear
      state.memory    = 0;
      state.hasMemory = false;
      memBadge.classList.remove('visible');
      break;

    case 'mr':   // Memory Recall
      if (!state.hasMemory) return;
      state.current     = String(state.memory);
      state.shouldReset = true;
      updateDisplay(state.current);
      break;

    case 'm+':   // Memory Add
      state.memory   += parseFloat(state.current);
      state.hasMemory = true;
      memBadge.classList.add('visible');  // Show M badge in display
      break;
  }
}


/* =============================================
   6. HISTORY MANAGEMENT
   Uses an array to store entries, re-renders DOM on change.
============================================= */
let historyData = [];  // Array of { expr, result } objects

function addToHistory(expr, result) {
  historyData.unshift({ expr, result }); // Add to front of array
  if (historyData.length > 50) historyData.pop(); // Cap at 50 items
  renderHistory();
}

function renderHistory() {
  // Show/hide the "empty" placeholder
  historyEmpty.style.display = historyData.length === 0 ? 'block' : 'none';

  // Remove all existing history items from DOM
  [...historyList.children].forEach(el => {
    if (el !== historyEmpty) el.remove();
  });

  // Create a DOM element for each history entry
  historyData.forEach((item) => {
    const div = document.createElement('div');    // createElement
    div.className = 'history-item';

    // innerHTML with template literal
    div.innerHTML = `
      <div class="history-expr">${item.expr} =</div>
      <div class="history-result">${formatDisplay(item.result)}</div>
    `;

    // Click to recall this result back into the calculator
    div.addEventListener('click', () => {
      state.current     = item.result;
      state.shouldReset = true;
      updateDisplay(item.result);
      expressionEl.textContent = item.expr + ' =';
    });

    historyList.insertBefore(div, historyEmpty);
  });
}

// Format number with Indian locale commas for display
function formatDisplay(val) {
  const num = parseFloat(val);
  if (isNaN(num)) return val;
  return num.toLocaleString('en-IN', { maximumFractionDigits: 8 });
}

// Clear history button listener
document.getElementById('clearHistory').addEventListener('click', () => {
  historyData = [];
  renderHistory();
});


/* =============================================
   7. EVENT DELEGATION
   One click listener on the parent .btn-grid,
   instead of individual listeners on every button.
   Uses event.target.closest() to find the button.
============================================= */
document.querySelector('.btn-grid').addEventListener('click', (event) => {
  const btn = event.target.closest('.btn');
  if (!btn) return;  // Clicked outside a button

  const value  = btn.dataset.value;   // Read data-value attribute
  const action = btn.dataset.action;  // Read data-action attribute

  // Route digit / operator presses
  if (value !== undefined) {
    if (['+', '−', '×', '÷'].includes(value)) {
      inputOperator(value);
    } else {
      inputDigit(value);
    }
  }

  // Route action button presses
  if (action) {
    switch (action) {
      case 'clear':     clearAll();             break;
      case 'backspace': handleBackspace();       break;
      case 'equals':    performEquals();         break;
      case 'sqrt':
      case 'square':
      case 'inverse':
      case 'log':
      case 'ln':
      case 'sin':
      case 'cos':       handleFunction(action); break;
      case 'mc':
      case 'mr':
      case 'm+':        handleMemory(action);   break;
    }
  }
});


/* =============================================
   8. KEYBOARD SUPPORT
   Map keyboard keys to calculator actions.
   Listens on document so any key press is caught.
============================================= */
const keyMap = {
  '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
  '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  '.': '.',
  '+': '+', '-': '−', '*': '×', '/': '÷',
  'Enter': 'equals', '=': 'equals',
  'Escape': 'clear', 'Backspace': 'backspace',
};

document.addEventListener('keydown', (event) => {
  // Prevent browser defaults (e.g. / opening search, Enter submitting forms)
  if (['+', '-', '*', '/', 'Enter'].includes(event.key)) {
    event.preventDefault();
  }

  const mapped = keyMap[event.key];
  if (!mapped) return;  // Unmapped key — ignore

  highlightButton(event.key);  // Visual feedback

  // Route to the correct handler
  if (['+', '−', '×', '÷'].includes(mapped)) {
    inputOperator(mapped);
  } else if (['equals', 'clear', 'backspace'].includes(mapped)) {
    if (mapped === 'equals')    performEquals();
    if (mapped === 'clear')     clearAll();
    if (mapped === 'backspace') handleBackspace();
  } else {
    inputDigit(mapped);
  }
});


// Briefly highlight the matching on-screen button when a key is pressed
function highlightButton(key) {
  const btns = document.querySelectorAll('.btn');  // NodeList → forEach

  btns.forEach(btn => {
    const v = btn.dataset.value;
    const a = btn.dataset.action;

    const matches =
      (v === key) ||
      (v === keyMap[key]) ||
      (a === 'equals'    && (key === 'Enter' || key === '=')) ||
      (a === 'clear'     && key === 'Escape') ||
      (a === 'backspace' && key === 'Backspace');

    if (matches) {
      btn.classList.add('active-key');
      setTimeout(() => btn.classList.remove('active-key'), 120); // Remove after 120ms
    }
  });
}


/* =============================================
   9. INITIALIZATION
   Run once when the page loads.
============================================= */
updateDisplay('0');
renderHistory();