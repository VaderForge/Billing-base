/**
 * Inventory Management System - Main App Script
 * Handles API calls, UI updates, and global functions
 * Enhanced with Dark Mode, Animations, Toast Notifications, and Accessibility
 */

// Configuration
const API_BASE_URL = 'http://localhost:5000/api';
const LOW_STOCK_THRESHOLD = 10;

// ============================================
// PHASE 2-10: ENHANCED FEATURES
// ============================================

/**
 * DARK MODE SYSTEM
 */
const DarkMode = {
  key: 'inventory-dark-mode',
  
  init() {
    this.loadPreference();
    this.setupToggle();
  },

  loadPreference() {
    const isDark = localStorage.getItem(this.key) === 'true';
    if (isDark) {
      this.enable();
    } else {
      this.disable();
    }
  },

  toggle() {
    if (document.documentElement.classList.contains('dark-mode')) {
      this.disable();
    } else {
      this.enable();
    }
  },

  enable() {
    document.documentElement.classList.add('dark-mode');
    localStorage.setItem(this.key, 'true');
    this.updateToggleButton();
  },

  disable() {
    document.documentElement.classList.remove('dark-mode');
    localStorage.setItem(this.key, 'false');
    this.updateToggleButton();
  },

  setupToggle() {
    const btn = document.getElementById('dark-mode-btn');
    if (btn) {
      btn.addEventListener('click', () => this.toggle());
    }
  },

  updateToggleButton() {
    const btn = document.getElementById('dark-mode-btn');
    if (btn) {
      const isDark = document.documentElement.classList.contains('dark-mode');
      btn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    }
  }
};

/**
 * TOAST NOTIFICATION SYSTEM
 */
const Toast = {
  container: null,

  init() {
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },

  show(message, type = 'info', title = '', duration = 5000) {
    this.init();
    
    const toast = document.createElement('div');
    toast.className = `toast ${type} animate-slideup`;
    
    const icons = {
      success: 'fa-check-circle',
      error: 'fa-exclamation-circle',
      warning: 'fa-triangle-exclamation',
      info: 'fa-info-circle'
    };

    toast.innerHTML = `
      <div class="toast-icon">
        <i class="fas ${icons[type] || icons.info}"></i>
      </div>
      <div class="toast-content">
        ${title ? `<div class="toast-title">${title}</div>` : ''}
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" aria-label="Close notification">
        <i class="fas fa-times"></i>
      </button>
    `;

    this.container.appendChild(toast);

    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => this.remove(toast));

    if (duration > 0) {
      setTimeout(() => this.remove(toast), duration);
    }

    return toast;
  },

  remove(toast) {
    toast.classList.add('closing');
    setTimeout(() => {
      toast.remove();
    }, 300);
  },

  success(message, title = 'Success') {
    return this.show(message, 'success', title);
  },

  error(message, title = 'Error') {
    return this.show(message, 'error', title);
  },

  warning(message, title = 'Warning') {
    return this.show(message, 'warning', title);
  },

  info(message, title = 'Info') {
    return this.show(message, 'info', title);
  }
};

/**
 * MOBILE MENU TOGGLE
 */
const MobileMenu = {
  init() {
    const hamburger = document.getElementById('hamburger');
    const menu = document.getElementById('nav-menu');

    if (hamburger && menu) {
      hamburger.addEventListener('click', () => this.toggle(hamburger, menu));
      hamburger.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          this.toggle(hamburger, menu);
        }
      });

      // Close menu when link is clicked
      menu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => this.close(hamburger, menu));
      });
    }
  },

  toggle(hamburger, menu) {
    hamburger.classList.toggle('active');
    menu.classList.toggle('active');
  },

  close(hamburger, menu) {
    hamburger.classList.remove('active');
    menu.classList.remove('active');
  }
};

/**
 * ACTIVE PAGE INDICATOR
 */
const PageIndicator = {
  init() {
    const currentPage = this.getCurrentPage();
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('data-page') === currentPage) {
        link.classList.add('active');
      }
    });
  },

  getCurrentPage() {
    const path = window.location.pathname;
    if (path.includes('products')) return 'products';
    if (path.includes('categories')) return 'categories';
    if (path.includes('stock')) return 'stock';
    if (path.includes('billing')) return 'billing';
    return 'dashboard';
  }
};

/**
 * FORM VALIDATION HELPER
 */
const FormValidator = {
  validators: {
    email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    required: (value) => value.trim().length > 0,
    number: (value) => !isNaN(value) && value !== '',
    minLength: (min) => (value) => value.length >= min,
    maxLength: (max) => (value) => value.length <= max
  },

  validate(input, rules = []) {
    const value = input.value;
    const errors = [];

    for (const rule of rules) {
      if (typeof rule === 'string') {
        if (!this.validators[rule](value)) {
          errors.push(rule);
        }
      } else if (typeof rule === 'function') {
        if (!rule(value)) {
          errors.push('validation failed');
        }
      }
    }

    this.updateUI(input, errors);
    return errors.length === 0;
  },

  updateUI(input, errors) {
    const formGroup = input.closest('.form-group');
    if (!formGroup) return;

    input.classList.toggle('error', errors.length > 0);
    
    let validationEl = formGroup.querySelector('.form-validation');
    if (validationEl) {
      validationEl.remove();
    }

    if (errors.length > 0) {
      const validation = document.createElement('div');
      validation.className = 'form-validation error';
      validation.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${this.getErrorMessage(errors[0])}</span>
      `;
      formGroup.appendChild(validation);
    } else if (input.value.trim()) {
      const validation = document.createElement('div');
      validation.className = 'form-validation success';
      validation.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>Looks good!</span>
      `;
      formGroup.appendChild(validation);
    }
  },

  getErrorMessage(error) {
    const messages = {
      'required': 'This field is required',
      'email': 'Please enter a valid email',
      'number': 'Please enter a valid number',
      'minLength': 'Input is too short',
      'maxLength': 'Input is too long'
    };
    return messages[error] || 'Invalid input';
  }
};

/**
 * MODAL DIALOG SYSTEM
 */
const Modal = {
  create(options = {}) {
    const {
      title = 'Modal',
      content = '',
      size = 'medium',
      footer = true,
      primaryBtn = 'Save',
      secondaryBtn = 'Cancel',
      onPrimary = null,
      onSecondary = null
    } = options;

    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    // Create modal
    const modal = document.createElement('div');
    modal.className = `modal ${size}`;

    // Header
    const header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = `
      <h3>${title}</h3>
      <button class="modal-close" aria-label="Close modal">
        <i class="fas fa-times"></i>
      </button>
    `;

    // Body
    const body = document.createElement('div');
    body.className = 'modal-body';
    body.innerHTML = content;

    // Footer
    let footerEl = null;
    if (footer) {
      footerEl = document.createElement('div');
      footerEl.className = 'modal-footer';
      footerEl.innerHTML = `
        <button class="btn btn-outline">
          <i class="fas fa-times icon-mr"></i>${secondaryBtn}
        </button>
        <button class="btn btn-primary">
          <i class="fas fa-check icon-mr"></i>${primaryBtn}
        </button>
      `;
    }

    // Assemble
    modal.appendChild(header);
    modal.appendChild(body);
    if (footerEl) modal.appendChild(footerEl);
    overlay.appendChild(modal);

    // Event listeners
    const closeBtn = header.querySelector('.modal-close');
    closeBtn.addEventListener('click', () => this.close(overlay));
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.close(overlay);
    });

    if (footerEl) {
      const buttons = footerEl.querySelectorAll('button');
      buttons[0].addEventListener('click', () => {
        if (onSecondary) onSecondary();
        this.close(overlay);
      });
      buttons[1].addEventListener('click', () => {
        if (onPrimary) onPrimary();
        this.close(overlay);
      });
    }

    return overlay;
  },

  open(modalEl) {
    document.body.appendChild(modalEl);
    setTimeout(() => modalEl.classList.add('active'), 10);
  },

  close(modalEl) {
    modalEl.classList.remove('active');
    setTimeout(() => modalEl.remove(), 300);
  }
};

/**
 * KEYBOARD SHORTCUTS
 */
const Shortcuts = {
  init() {
    document.addEventListener('keydown', (e) => {
      // Ctrl/Cmd + D: Toggle dark mode
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        DarkMode.toggle();
        Toast.info('Dark mode toggled', 'Theme');
      }

      // Escape: Close mobile menu
      if (e.key === 'Escape') {
        const menu = document.getElementById('nav-menu');
        const hamburger = document.getElementById('hamburger');
        if (menu && hamburger) {
          menu.classList.remove('active');
          hamburger.classList.remove('active');
        }
      }
    });
  }
};

/**
 * PAGE LOAD ANIMATIONS
 */
const PageAnimation = {
  init() {
    // Animate stat cards on load
    const cards = document.querySelectorAll('.stat-card');
    cards.forEach((card, index) => {
      card.style.animation = `slideInUp 0.5s ease-out ${index * 0.1}s both`;
    });

    // Animate action buttons
    const buttons = document.querySelectorAll('.action-btn');
    buttons.forEach((btn, index) => {
      btn.style.animation = `slideInUp 0.5s ease-out ${0.4 + index * 0.1}s both`;
    });
  }
};

/**
 * INITIALIZATION
 */
function initializeEnhancements() {
  DarkMode.init();
  Toast.init();
  MobileMenu.init();
  PageIndicator.init();
  Shortcuts.init();
  PageAnimation.init();
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeEnhancements);
} else {
  initializeEnhancements();
}

// ============================================
// API REQUEST HELPER
// ============================================

/**
 * Make API requests with error handling
 * @param {string} endpoint - API endpoint
 * @param {object} options - Fetch options
 * @returns {Promise}
 */
async function apiRequest(endpoint, options = {}) {
  try {
    const url = `${API_BASE_URL}${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    Toast.error(error.message || 'An error occurred', 'API Error');
    throw error;
  }
}

// ============================================
// CATEGORY API
// ============================================

/**
 * Get all categories
 */
async function getCategories() {
  return await apiRequest('/categories');
}

/**
 * Create new category
 * @param {string} name - Category name
 */
async function createCategory(name) {
  return await apiRequest('/categories', {
    method: 'POST',
    body: JSON.stringify({ name })
  });
}

/**
 * Update category
 * @param {number} id - Category ID
 * @param {string} name - New category name
 */
async function updateCategory(id, name) {
  return await apiRequest(`/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name })
  });
}

/**
 * Delete category
 * @param {number} id - Category ID
 */
async function deleteCategory(id) {
  return await apiRequest(`/categories/${id}`, {
    method: 'DELETE'
  });
}

// ============================================
// PRODUCT API
// ============================================

/**
 * Get all products
 */
async function getProducts() {
  return await apiRequest('/products');
}

/**
 * Get single product
 * @param {number} id - Product ID
 */
async function getProduct(id) {
  return await apiRequest(`/products/${id}`);
}

/**
 * Create new product
 * @param {object} productData - Product data
 */
async function createProduct(productData) {
  return await apiRequest('/products', {
    method: 'POST',
    body: JSON.stringify(productData)
  });
}

/**
 * Update product
 * @param {number} id - Product ID
 * @param {object} productData - Product data
 */
async function updateProduct(id, productData) {
  return await apiRequest(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(productData)
  });
}

/**
 * Delete product
 * @param {number} id - Product ID
 */
async function deleteProduct(id) {
  return await apiRequest(`/products/${id}`, {
    method: 'DELETE'
  });
}

// ============================================
// STOCK API
// ============================================

/**
 * Add stock (Stock IN)
 * @param {number} productId - Product ID
 * @param {number} quantity - Quantity to add
 * @param {string} notes - Notes
 */
async function addStockIn(productId, quantity, notes = '') {
  return await apiRequest('/stock/in', {
    method: 'POST',
    body: JSON.stringify({
      product_id: productId,
      quantity,
      notes
    })
  });
}

/**
 * Remove stock (Stock OUT)
 * @param {number} productId - Product ID
 * @param {number} quantity - Quantity to remove
 * @param {string} notes - Notes
 */
async function removeStockOut(productId, quantity, notes = '') {
  return await apiRequest('/stock/out', {
    method: 'POST',
    body: JSON.stringify({
      product_id: productId,
      quantity,
      notes
    })
  });
}

/**
 * Get stock history
 * @param {object} filters - Filter options
 */
async function getStockHistory(filters = {}) {
  const params = new URLSearchParams();
  if (filters.productId) params.append('product_id', filters.productId);
  if (filters.type) params.append('movement_type', filters.type);
  params.append('limit', filters.limit || 100);
  params.append('offset', filters.offset || 0);

  return await apiRequest(`/stock/history?${params.toString()}`);
}

// ============================================
// BILLING/INVOICE API
// ============================================

/**
 * Create a new invoice/bill
 * @param {object} billData - Bill details with items
 */
async function createBill(billData) {
  return await apiRequest('/bills/create', {
    method: 'POST',
    body: JSON.stringify(billData)
  });
}

/**
 * Get all invoices/bills
 * @param {object} filters - Filter options
 */
async function getAllBills(filters = {}) {
  const params = new URLSearchParams();
  if (filters.status) params.append('status', filters.status);
  if (filters.customerName) params.append('customer_name', filters.customerName);
  params.append('limit', filters.limit || 20);
  params.append('offset', filters.offset || 0);

  return await apiRequest(`/bills?${params.toString()}`);
}

/**
 * Get bill details with items
 * @param {number} billId - Bill ID
 */
async function getBillById(billId) {
  return await apiRequest(`/bills/${billId}`);
}

/**
 * Update bill status
 * @param {number} billId - Bill ID
 * @param {string} status - New status (pending, paid, cancelled)
 * @param {string} paymentMethod - Payment method
 */
async function updateBillStatus(billId, status, paymentMethod = '') {
  return await apiRequest(`/bills/${billId}`, {
    method: 'PUT',
    body: JSON.stringify({ status, payment_method: paymentMethod })
  });
}

/**
 * Delete a bill (only pending)
 * @param {number} billId - Bill ID
 */
async function deleteBill(billId) {
  return await apiRequest(`/bills/${billId}`, {
    method: 'DELETE'
  });
}

/**
 * Get sales summary/analytics
 * @param {object} filters - Date filters
 */
async function getSalesSummary(filters = {}) {
  const params = new URLSearchParams();
  if (filters.startDate) params.append('start_date', filters.startDate);
  if (filters.endDate) params.append('end_date', filters.endDate);

  return await apiRequest(`/bills/summary/analytics?${params.toString()}`);
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Show notification message
 * @param {string} message - Message text
 * @param {string} type - Message type (success, error, info)
 */
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => notification.remove(), 3000);
}

/**
 * Show loading spinner
 */
function showSpinner() {
  const spinner = document.getElementById('loading-spinner');
  if (spinner) spinner.classList.remove('hidden');
}

/**
 * Hide loading spinner
 */
function hideSpinner() {
  const spinner = document.getElementById('loading-spinner');
  if (spinner) spinner.classList.add('hidden');
}

/**
 * Open modal dialog
 * @param {string} modalId - Modal element ID
 */
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('active');
}

/**
 * Close modal dialog
 * @param {string} modalId - Modal element ID
 */
function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('active');
}

/**
 * Format date to readable string
 * @param {string} dateString - ISO date string
 * @returns {string}
 */
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Format currency
 * @param {number} amount - Amount to format
 * @returns {string}
 */
function formatCurrency(amount) {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

/**
 * Format number with thousands separator
 * @param {number} num - Number to format
 * @returns {string}
 */
function formatNumber(num) {
  return num.toLocaleString('en-US');
}

/**
 * Get stock status badge
 * @param {number} stock - Stock quantity
 * @returns {object} - Badge config
 */
function getStockStatus(stock) {
  if (stock < LOW_STOCK_THRESHOLD) {
    return { class: 'critical', text: `${stock} ⚠️` };
  } else if (stock < LOW_STOCK_THRESHOLD * 2) {
    return { class: 'low', text: `${stock} 📦` };
  } else {
    return { class: 'normal', text: `${stock} ✓` };
  }
}

/**
 * Validate email
 * @param {string} email - Email to validate
 * @returns {boolean}
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Clear form inputs
 * @param {string} formId - Form element ID
 */
function clearForm(formId) {
  const form = document.getElementById(formId);
  if (form) form.reset();
}

/**
 * Check if value is empty
 * @param {*} value - Value to check
 * @returns {boolean}
 */
function isEmpty(value) {
  return value === null || value === undefined || value === '' || (typeof value === 'string' && value.trim() === '');
}

/**
 * Disable form buttons
 * @param {HTMLElement} form - Form element
 * @param {boolean} disabled - Disabled state
 */
function setFormDisabled(form, disabled) {
  const buttons = form.querySelectorAll('button');
  buttons.forEach(btn => btn.disabled = disabled);
}

/**
 * Navigate to page
 * @param {string} pagePath - Page path
 */
function navigateTo(pagePath) {
  window.location.href = pagePath;
}

/**
 * Get URL query parameters
 * @returns {object}
 */
function getQueryParams() {
  const params = {};
  const searchParams = new URLSearchParams(window.location.search);
  searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}

// ============================================
// TABLE HELPER FUNCTIONS
// ============================================

/**
 * Create table row from object
 * @param {object} item - Item data
 * @param {array} columns - Column configuration
 * @returns {string} - HTML string
 */
function createTableRow(item, columns) {
  let html = '<tr>';
  columns.forEach(col => {
    const value = item[col.field];
    if (col.render) {
      html += `<td>${col.render(value, item)}</td>`;
    } else {
      html += `<td>${value || '-'}</td>`;
    }
  });
  html += '</tr>';
  return html;
}

/**
 * Empty table body
 * @param {string} tbodyId - Tbody element ID
 */
function clearTable(tbodyId) {
  const tbody = document.getElementById(tbodyId);
  if (tbody) tbody.innerHTML = '';
}

// ============================================
// SEARCH & FILTER HELPERS
// ============================================

/**
 * Filter array of objects
 * @param {array} data - Array to filter
 * @param {string} searchTerm - Search term
 * @param {array} searchFields - Fields to search in
 * @returns {array}
 */
function searchData(data, searchTerm, searchFields = []) {
  if (!searchTerm || searchTerm.trim() === '') return data;

  const term = searchTerm.toLowerCase();
  return data.filter(item => 
    searchFields.some(field => 
      String(item[field]).toLowerCase().includes(term)
    )
  );
}

/**
 * Filter array by category
 * @param {array} data - Array to filter
 * @param {number} categoryId - Category ID
 * @returns {array}
 */
function filterByCategory(data, categoryId) {
  if (!categoryId) return data;
  return data.filter(item => item.category_id === parseInt(categoryId));
}

/**
 * Filter array by movement type
 * @param {array} data - Array to filter
 * @param {string} type - Movement type (IN/OUT)
 * @returns {array}
 */
function filterByMovementType(data, type) {
  if (!type) return data;
  return data.filter(item => item.movement_type === type);
}

// ============================================
// VALIDATION HELPERS
// ============================================

/**
 * Validate product form data
 * @param {object} data - Product data
 * @returns {object} - Validation result
 */
function validateProductData(data) {
  const errors = {};

  if (isEmpty(data.name)) {
    errors.name = 'Product name is required';
  }

  if (isEmpty(data.price) || isNaN(data.price) || data.price <= 0) {
    errors.price = 'Valid price is required';
  }

  if (isEmpty(data.stock) || isNaN(data.stock) || data.stock < 0) {
    errors.stock = 'Valid stock quantity is required';
  }

  if (isEmpty(data.category_id)) {
    errors.category_id = 'Category is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validate category form data
 * @param {object} data - Category data
 * @returns {object} - Validation result
 */
function validateCategoryData(data) {
  const errors = {};

  if (isEmpty(data.name)) {
    errors.name = 'Category name is required';
  }

  if (data.name && data.name.length < 2) {
    errors.name = 'Category name must be at least 2 characters';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validate stock movement data
 * @param {object} data - Stock movement data
 * @returns {object} - Validation result
 */
function validateStockData(data) {
  const errors = {};

  if (isEmpty(data.product_id)) {
    errors.product_id = 'Product is required';
  }

  if (isEmpty(data.quantity) || isNaN(data.quantity) || data.quantity <= 0) {
    errors.quantity = 'Valid quantity is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Display form validation errors
 * @param {object} errors - Error object
 */
function displayFormErrors(errors) {
  Object.keys(errors).forEach(field => {
    const input = document.querySelector(`[name="${field}"]`);
    if (input) {
      const errorEl = input.parentElement.querySelector('.error-message');
      if (errorEl) {
        errorEl.textContent = errors[field];
      }
    }
  });
}

/**
 * Clear form validation errors
 * @param {string} formId - Form element ID
 */
function clearFormErrors(formId) {
  const form = document.getElementById(formId);
  if (form) {
    form.querySelectorAll('.error-message').forEach(el => {
      el.textContent = '';
    });
  }
}

// ============================================
// LOCAL STORAGE HELPERS
// ============================================

/**
 * Save data to localStorage
 * @param {string} key - Storage key
 * @param {*} value - Value to store
 */
function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Storage error:', error);
  }
}

/**
 * Get data from localStorage
 * @param {string} key - Storage key
 * @returns {*}
 */
function getFromStorage(key) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.error('Storage error:', error);
    return null;
  }
}

/**
 * Remove data from localStorage
 * @param {string} key - Storage key
 */
function removeFromStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error('Storage error:', error);
  }
}

// ============================================
// EXPORT FOR USE IN HTML
// ============================================

// This makes functions available in HTML onclick handlers
if (typeof window !== 'undefined') {
  window.apiRequest = apiRequest;
  window.getCategories = getCategories;
  window.createCategory = createCategory;
  window.updateCategory = updateCategory;
  window.deleteCategory = deleteCategory;
  window.getProducts = getProducts;
  window.getProduct = getProduct;
  window.createProduct = createProduct;
  window.updateProduct = updateProduct;
  window.deleteProduct = deleteProduct;
  window.addStockIn = addStockIn;
  window.removeStockOut = removeStockOut;
  window.getStockHistory = getStockHistory;

  // Billing API functions
  window.createBill = createBill;
  window.getAllBills = getAllBills;
  window.getBillById = getBillById;
  window.updateBillStatus = updateBillStatus;
  window.deleteBill = deleteBill;
  window.getSalesSummary = getSalesSummary;

  window.showNotification = showNotification;
  window.showSpinner = showSpinner;
  window.hideSpinner = hideSpinner;
  window.openModal = openModal;
  window.closeModal = closeModal;
  window.formatDate = formatDate;
  window.formatCurrency = formatCurrency;
  window.formatNumber = formatNumber;
  window.getStockStatus = getStockStatus;
  window.clearForm = clearForm;
  window.isEmpty = isEmpty;
  window.searchData = searchData;
  window.filterByCategory = filterByCategory;
  window.filterByMovementType = filterByMovementType;
  window.validateProductData = validateProductData;
  window.validateCategoryData = validateCategoryData;
  window.validateStockData = validateStockData;
  window.displayFormErrors = displayFormErrors;
  window.clearFormErrors = clearFormErrors;
  window.navigateTo = navigateTo;
}

console.log('✓ App.js loaded successfully');
