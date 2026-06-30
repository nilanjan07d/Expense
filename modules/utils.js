// utils.js — form handling and enhanced UI utilities
// =====================================================

// ---------- Form Submission ----------
function handleAddExpense() {
  const desc = document.getElementById('desc');
  const amount = document.getElementById('amount');
  const category = document.getElementById('category');
  const date = document.getElementById('date');
  const msgEl = document.getElementById('formMsg');

  // Validate inputs
  if (!desc.value.trim()) {
    showMsg('formMsg', 'Please enter a description.', 'error');
    desc.focus();
    return;
  }

  const amountValue = parseFloat(amount.value);
  if (!amount.value || isNaN(amountValue) || amountValue <= 0) {
    showMsg('formMsg', 'Please enter a valid amount greater than 0.', 'error');
    amount.focus();
    return;
  }

  if (!date.value) {
    showMsg('formMsg', 'Please select a date.', 'error');
    date.focus();
    return;
  }

  // Add expense
  const result = addExpense(desc.value, amountValue, category.value, date.value);
  
  if (result.success) {
    // Clear form
    desc.value = '';
    amount.value = '';
    date.value = '';
    
    // Set date to today
    const today = new Date().toISOString().split('T')[0];
    date.value = today;
    
    // Show success
    showMsg('formMsg', result.message, 'success');
    
    // Refresh other views if visible
    if (document.getElementById('expenseBody')) renderHistory();
    if (document.getElementById('totalAmt')) renderSummary();
  } else {
    showMsg('formMsg', result.message, 'error');
  }
}

// ---------- Enhanced Form Helpers ----------
function setTodayDate() {
  const dateInput = document.getElementById('date');
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
  }
}

function clearForm() {
  const fields = ['desc', 'amount'];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  setTodayDate();
}

function setDefaultCategory(category = 'Food') {
  const select = document.getElementById('category');
  if (select) select.value = category;
}

// ---------- Keyboard Shortcuts ----------
document.addEventListener('keydown', function(e) {
  // Ctrl+Enter or Cmd+Enter to submit form
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    const form = document.querySelector('.box');
    if (form && document.getElementById('desc')) {
      e.preventDefault();
      handleAddExpense();
    }
  }
  
  // Escape to clear form
  if (e.key === 'Escape') {
    clearForm();
  }
});

// ---------- Auto-save on blur (optional) ----------
function setupAutoSave() {
  const fields = ['desc', 'amount', 'category', 'date'];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('blur', function() {
        // Save to session storage as draft
        try {
          const draft = {
            desc: document.getElementById('desc')?.value || '',
            amount: document.getElementById('amount')?.value || '',
            category: document.getElementById('category')?.value || 'Food',
            date: document.getElementById('date')?.value || ''
          };
          sessionStorage.setItem('expenseDraft', JSON.stringify(draft));
        } catch (e) { /* ignore */ }
      });
    }
  });
}

function loadDraft() {
  try {
    const draft = sessionStorage.getItem('expenseDraft');
    if (draft) {
      const data = JSON.parse(draft);
      const desc = document.getElementById('desc');
      const amount = document.getElementById('amount');
      const category = document.getElementById('category');
      const date = document.getElementById('date');
      
      if (desc && data.desc) desc.value = data.desc;
      if (amount && data.amount) amount.value = data.amount;
      if (category && data.category) category.value = data.category;
      if (date && data.date) date.value = data.date;
    }
  } catch (e) { /* ignore */ }
}

// ---------- Export ----------
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    handleAddExpense,
    setTodayDate,
    clearForm,
    setDefaultCategory,
    setupAutoSave,
    loadDraft
  };
}