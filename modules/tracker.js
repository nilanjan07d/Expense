// tracker.js — manages expense data with localStorage persistence
// ================================================================

const STORAGE_KEY = 'expenseAppData';

// ---------- Data Management ----------
function getExpenses() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error loading expenses:', error);
    return [];
  }
}

function saveExpenses(expenses) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch (error) {
    console.error('Error saving expenses:', error);
  }
}

function addExpense(desc, amount, category, date) {
  // Validate inputs
  if (!desc || !desc.trim()) return { success: false, message: 'Description is required.' };
  if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
    return { success: false, message: 'Please enter a valid amount greater than 0.' };
  }
  if (!category) return { success: false, message: 'Category is required.' };
  if (!date) return { success: false, message: 'Date is required.' };

  const expenses = getExpenses();
  const newExpense = {
    id: Date.now(), // Unique timestamp-based ID
    desc: desc.trim(),
    amount: parseFloat(amount),
    category: category,
    date: date
  };

  expenses.push(newExpense);
  saveExpenses(expenses);
  return { success: true, message: 'Expense added successfully!', expense: newExpense };
}

function deleteExpense(id) {
  let expenses = getExpenses();
  const filtered = expenses.filter(e => e.id !== id);
  if (filtered.length === expenses.length) {
    return { success: false, message: 'Expense not found.' };
  }
  saveExpenses(filtered);
  return { success: true, message: 'Expense deleted successfully.' };
}

function updateExpense(id, updates) {
  let expenses = getExpenses();
  const index = expenses.findIndex(e => e.id === id);
  if (index === -1) return { success: false, message: 'Expense not found.' };

  expenses[index] = { ...expenses[index], ...updates };
  saveExpenses(expenses);
  return { success: true, message: 'Expense updated successfully.' };
}

// ---------- Calculations ----------
function getTotal(expenses = null) {
  const data = expenses || getExpenses();
  return data.reduce((sum, e) => sum + e.amount, 0);
}

function getAverage(expenses = null) {
  const data = expenses || getExpenses();
  return data.length > 0 ? getTotal(data) / data.length : 0;
}

function getByCategory(expenses = null) {
  const data = expenses || getExpenses();
  const cats = {};
  data.forEach(e => {
    cats[e.category] = (cats[e.category] || 0) + e.amount;
  });
  return cats;
}

function getCategoryTotals(expenses = null) {
  const data = expenses || getExpenses();
  const categories = ['Food', 'Transport', 'Bills', 'Health', 'Other'];
  const totals = {};
  categories.forEach(cat => {
    totals[cat] = data.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0);
  });
  return totals;
}

function getExpensesByDateRange(startDate, endDate, expenses = null) {
  const data = expenses || getExpenses();
  return data.filter(e => e.date >= startDate && e.date <= endDate);
}

// ---------- Rendering ----------
function renderHistory() {
  const tbody = document.getElementById('expenseBody');
  if (!tbody) return;

  const filter = document.getElementById('catFilter')?.value || 'all';
  const expenses = getExpenses();
  const filtered = filter === 'all' ? expenses : expenses.filter(e => e.category === filter);

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="padding:2rem; text-align:center; color:#64748b;">
      <i class="fas fa-inbox" style="font-size:1.2rem; margin-right:8px;"></i>No expenses found
    </td></tr>`;
    return;
  }

  // Sort by date (newest first)
  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  tbody.innerHTML = filtered.map(e => `
    <tr>
      <td>${formatDate(e.date)}</td>
      <td><strong>${escapeHtml(e.desc)}</strong></td>
      <td><span class="category-badge">${escapeHtml(e.category)}</span></td>
      <td style="font-weight:600; color:#0f2b3d;">$${e.amount.toFixed(2)}</td>
      <td>
        <button class="action-btn" onclick="handleDeleteExpense(${e.id})" title="Delete expense">
          <i class="fas fa-trash-can"></i>
        </button>
      </td>
    </tr>
  `).join('');

  // Update message if exists
  const msgEl = document.getElementById('expMsg');
  if (msgEl && filtered.length > 0) {
    msgEl.className = 'msg hidden';
  }
}

function renderSummary() {
  const expenses = getExpenses();
  const total = getTotal(expenses);
  const count = expenses.length;
  const avg = getAverage(expenses);

  // Update cards
  const totalEl = document.getElementById('totalAmt');
  const countEl = document.getElementById('totalCount');
  const avgEl = document.getElementById('avgAmt');

  if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;
  if (countEl) countEl.textContent = count;
  if (avgEl) avgEl.textContent = `$${avg.toFixed(2)}`;

  // Render bar chart
  renderBarChart(expenses);
}

function renderBarChart(expenses = null) {
  const container = document.getElementById('barChart');
  if (!container) return;

  const data = expenses || getExpenses();
  const totals = getCategoryTotals(data);
  const maxVal = Math.max(...Object.values(totals), 1);

  if (data.length === 0) {
    container.innerHTML = `<p style="color:#64748b; padding:1rem 0; text-align:center;">
      <i class="fas fa-chart-pie" style="margin-right:8px;"></i>No expenses to summarize.
    </p>`;
    return;
  }

  const categories = ['Food', 'Transport', 'Bills', 'Health', 'Other'];
  container.innerHTML = categories.map(cat => {
    const val = totals[cat] || 0;
    const pct = maxVal ? (val / maxVal) * 100 : 0;
    const hasValue = val > 0;
    
    return `
      <div class="bar-item">
        <span class="bar-label">
          <i class="fas ${getCategoryIcon(cat)}" style="margin-right:4px;"></i>
          ${cat}
        </span>
        <div class="bar-track">
          <div class="bar-fill" style="width:${pct}%; ${!hasValue ? 'opacity:0.3;' : ''}">
            ${hasValue ? `$${val.toFixed(2)}` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ---------- UI Helpers ----------
function showMsg(elementId, text, type = 'success') {
  const el = document.getElementById(elementId);
  if (!el) return;

  // Remove old classes
  el.className = 'msg';
  
  // Add message
  el.textContent = text;
  el.classList.add('show', type);
  
  // Auto-hide after 3 seconds
  if (window.msgTimeout) clearTimeout(window.msgTimeout);
  window.msgTimeout = setTimeout(() => {
    el.classList.remove('show');
  }, 3000);
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function getCategoryIcon(category) {
  const icons = {
    'Food': 'fa-utensils',
    'Transport': 'fa-car',
    'Bills': 'fa-file-invoice',
    'Health': 'fa-heartbeat',
    'Other': 'fa-ellipsis-h'
  };
  return icons[category] || 'fa-tag';
}

// ---------- Event Handlers ----------
function handleDeleteExpense(id) {
  if (!confirm('Are you sure you want to delete this expense?')) return;
  
  const result = deleteExpense(id);
  if (result.success) {
    // Refresh all views
    renderHistory();
    renderSummary();
    showMsg('expMsg', result.message, 'success');
  } else {
    showMsg('expMsg', result.message, 'error');
  }
}

// ---------- Export (for module usage if needed) ----------
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getExpenses,
    saveExpenses,
    addExpense,
    deleteExpense,
    updateExpense,
    getTotal,
    getAverage,
    getByCategory,
    getCategoryTotals,
    getExpensesByDateRange,
    renderHistory,
    renderSummary,
    renderBarChart,
    showMsg,
    formatDate,
    escapeHtml,
    handleDeleteExpense
  };
}