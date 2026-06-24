document.addEventListener('DOMContentLoaded', () => {
  // --- UI Element Selectors ---
  const passwordText = document.getElementById('passwordText');
  const copyBtn = document.getElementById('copyBtn');
  const lengthSlider = document.getElementById('lengthSlider');
  const lengthVal = document.getElementById('lengthVal');
  const uppercaseCheckbox = document.getElementById('uppercase');
  const lowercaseCheckbox = document.getElementById('lowercase');
  const numbersCheckbox = document.getElementById('numbers');
  const symbolsCheckbox = document.getElementById('symbols');
  const strengthText = document.getElementById('strengthText');
  const strengthBars = document.querySelectorAll('.strength-bar');
  const generateBtn = document.getElementById('generateBtn');
  const historyList = document.getElementById('historyList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');

  // --- Character Set Mappings ---
  const CHAR_SETS = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?~'
  };

  // --- Initialize Password History ---
  let passwordHistory = JSON.parse(localStorage.getItem('passwordHistory')) || [];

  // --- Helper Functions ---
  
  // Custom secure shuffle (Fisher-Yates) using crypto.getRandomValues
  const shuffleArray = (array) => {
    const arr = [...array];
    const len = arr.length;
    const randomBuffer = new Uint32Array(len);
    window.crypto.getRandomValues(randomBuffer);
    
    for (let i = len - 1; i > 0; i--) {
      const j = randomBuffer[i] % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // --- Password Generation Logic ---
  const generatePassword = () => {
    const length = parseInt(lengthSlider.value);
    const includeUpper = uppercaseCheckbox.checked;
    const includeLower = lowercaseCheckbox.checked;
    const includeNumbers = numbersCheckbox.checked;
    const includeSymbols = symbolsCheckbox.checked;

    let availableChars = '';
    let guaranteedChars = [];

    if (includeUpper) {
      availableChars += CHAR_SETS.uppercase;
      guaranteedChars.push(CHAR_SETS.uppercase[Math.floor(Math.random() * CHAR_SETS.uppercase.length)]);
    }
    if (includeLower) {
      availableChars += CHAR_SETS.lowercase;
      guaranteedChars.push(CHAR_SETS.lowercase[Math.floor(Math.random() * CHAR_SETS.lowercase.length)]);
    }
    if (includeNumbers) {
      availableChars += CHAR_SETS.numbers;
      guaranteedChars.push(CHAR_SETS.numbers[Math.floor(Math.random() * CHAR_SETS.numbers.length)]);
    }
    if (includeSymbols) {
      availableChars += CHAR_SETS.symbols;
      guaranteedChars.push(CHAR_SETS.symbols[Math.floor(Math.random() * CHAR_SETS.symbols.length)]);
    }

    if (availableChars.length === 0) {
      passwordText.textContent = 'Select Options';
      passwordText.classList.add('placeholder');
      updateStrengthMeter('', 0);
      return '';
    }

    let passwordArr = [...guaranteedChars];
    const fillLength = length - passwordArr.length;

    // Generate random values for remaining characters
    if (fillLength > 0) {
      const randomBuffer = new Uint32Array(fillLength);
      window.crypto.getRandomValues(randomBuffer);
      for (let i = 0; i < fillLength; i++) {
        const randomIndex = randomBuffer[i] % availableChars.length;
        passwordArr.push(availableChars[randomIndex]);
      }
    }

    // Shuffle characters to ensure guaranteed ones are not predictably at the start
    const finalPassword = shuffleArray(passwordArr).join('');

    passwordText.textContent = finalPassword;
    passwordText.classList.remove('placeholder');

    // Calculate Entropy for strength validation
    const poolSize = (includeUpper ? 26 : 0) + (includeLower ? 26 : 0) + (includeNumbers ? 10 : 0) + (includeSymbols ? CHAR_SETS.symbols.length : 0);
    const entropy = length * Math.log2(poolSize);

    updateStrengthMeter(finalPassword, entropy);
    return finalPassword;
  };

  // --- Strength Indicator Logic ---
  const updateStrengthMeter = (password, entropy) => {
    // Reset all bars
    strengthBars.forEach(bar => {
      bar.className = 'strength-bar';
    });

    if (!password) {
      strengthText.textContent = 'None';
      strengthText.style.color = 'var(--text-muted)';
      return;
    }

    // Strength tier logic based on Shannon entropy bits
    let strength = 'Weak';
    let activeBars = 1;
    let colorClass = 'weak';
    let textColor = '#ef4444'; // Red

    if (entropy >= 80 && password.length >= 12) {
      strength = 'Secure';
      activeBars = 4;
      colorClass = 'secure';
      textColor = '#10b981'; // Green
    } else if (entropy >= 56 && password.length >= 10) {
      strength = 'Strong';
      activeBars = 3;
      colorClass = 'strong';
      textColor = 'var(--accent-cyan)'; // Cyan
    } else if (entropy >= 36 && password.length >= 8) {
      strength = 'Medium';
      activeBars = 2;
      colorClass = 'medium';
      textColor = '#f59e0b'; // Amber
    }

    strengthText.textContent = strength;
    strengthText.style.color = textColor;

    for (let i = 0; i < activeBars; i++) {
      strengthBars[i].classList.add(colorClass);
    }
  };

  // --- Copy Clipboard Logic ---
  const copyToClipboard = (text, element) => {
    if (!text || text === 'Select Options') return;

    navigator.clipboard.writeText(text).then(() => {
      // Toggle visual state on the specific button clicked
      element.classList.add('copied');
      const tooltip = element.querySelector('.tooltip');
      if (tooltip) tooltip.textContent = 'Copied!';

      // Change icon to Checkmark
      const originalSvg = element.innerHTML;
      element.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
        <span class="tooltip">Copied!</span>
      `;

      setTimeout(() => {
        element.classList.remove('copied');
        element.innerHTML = originalSvg;
      }, 1800);
    }).catch(err => {
      console.error('Failed to copy text: ', err);
    });
  };

  // --- Live Range Slider Progress Fill ---
  const updateSliderProgress = () => {
    const val = lengthSlider.value;
    lengthVal.textContent = val;
    
    // Calculate percentage representation
    const min = lengthSlider.min ? parseInt(lengthSlider.min) : 6;
    const max = lengthSlider.max ? parseInt(lengthSlider.max) : 32;
    const percentage = ((val - min) / (max - min)) * 100;
    
    lengthSlider.style.background = `linear-gradient(to right, var(--accent-cyan) 0%, var(--accent-purple) ${percentage}%, #181824 ${percentage}%, #181824 100%)`;
  };

  // --- History Log Management ---
  const renderHistory = () => {
    historyList.innerHTML = '';
    
    if (passwordHistory.length === 0) {
      historyList.innerHTML = '<div class="history-empty">No recent passwords</div>';
      return;
    }

    passwordHistory.forEach(item => {
      const historyItem = document.createElement('div');
      historyItem.className = 'history-item';
      historyItem.innerHTML = `
        <div class="history-pw-box">
          <span class="history-pw-text" title="${item.password}">${item.password}</span>
          <span class="history-meta">Len: ${item.length} • ${item.time}</span>
        </div>
        <button class="icon-btn copy-history-btn" aria-label="Copy password">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
          <span class="tooltip">Copy Password</span>
        </button>
      `;

      // Copy click action
      const itemCopyBtn = historyItem.querySelector('.copy-history-btn');
      itemCopyBtn.addEventListener('click', () => copyToClipboard(item.password, itemCopyBtn));
      
      historyList.appendChild(historyItem);
    });
  };

  const addPasswordToHistory = (password) => {
    if (!password || password === 'Select Options') return;

    // Check if the exact password was already added
    if (passwordHistory.length > 0 && passwordHistory[0].password === password) return;

    const date = new Date();
    const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    const newEntry = {
      password: password,
      length: password.length,
      time: timeString
    };

    passwordHistory.unshift(newEntry);
    
    // Cap history list size at 5 items
    if (passwordHistory.length > 5) {
      passwordHistory.pop();
    }

    localStorage.setItem('passwordHistory', JSON.stringify(passwordHistory));
    renderHistory();
  };

  // --- Event Listeners ---
  
  // Slider listeners
  lengthSlider.addEventListener('input', () => {
    updateSliderProgress();
    generatePassword();
  });

  // Checkbox state updates
  [uppercaseCheckbox, lowercaseCheckbox, numbersCheckbox, symbolsCheckbox].forEach(box => {
    box.addEventListener('change', () => {
      generatePassword();
    });
  });

  // Main Copy Button
  copyBtn.addEventListener('click', () => {
    copyToClipboard(passwordText.textContent, copyBtn);
  });

  // Generate Button Click
  generateBtn.addEventListener('click', () => {
    const password = generatePassword();
    addPasswordToHistory(password);
    
    // Add rotating rotation animation on button click
    const rotateSvg = generateBtn.querySelector('svg');
    rotateSvg.style.transform = 'rotate(360deg)';
    setTimeout(() => {
      rotateSvg.style.transform = '';
    }, 500);
  });

  // Clear History
  clearHistoryBtn.addEventListener('click', () => {
    passwordHistory = [];
    localStorage.removeItem('passwordHistory');
    renderHistory();
  });

  // --- Page Initialization ---
  updateSliderProgress();
  const initPw = generatePassword();
  addPasswordToHistory(initPw);
  renderHistory();
});
