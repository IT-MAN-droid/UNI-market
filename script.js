// Global variables
let currentUser = null;
let currentProduct = null;

// DOM elements
const navAuth = document.getElementById('nav-auth');
const navUser = document.getElementById('nav-user');
const userName = document.getElementById('user-name');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const logoutBtn = document.getElementById('logout-btn');
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('nav-menu');

// Modals
const loginModal = document.getElementById('login-modal');
const registerModal = document.getElementById('register-modal');
const paymentModal = document.getElementById('payment-modal');

// Forms
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const sellForm = document.getElementById('sell-form');

// Search and filter elements
const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');
const universityFilter = document.getElementById('university-filter');
const searchBtn = document.getElementById('search-btn');

// Content areas
const productsGrid = document.getElementById('products-grid');
const myProductsGrid = document.getElementById('my-products-grid');
const transactionsList = document.getElementById('transactions-list');
const loading = document.getElementById('loading');

// Tab elements
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadProducts();
});

function initializeApp() {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (token) {
        currentUser = JSON.parse(localStorage.getItem('user'));
        updateNavigation();
    }
}

function setupEventListeners() {
    // Navigation
    loginBtn.addEventListener('click', () => showModal('login-modal'));
    registerBtn.addEventListener('click', () => showModal('register-modal'));
    logoutBtn.addEventListener('click', logout);
    hamburger.addEventListener('click', toggleMobileMenu);

    // Modal close buttons
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            hideModal(modal.id);
        });
    });

    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            hideModal(e.target.id);
        }
    });

    // Forms
    loginForm.addEventListener('submit', handleLogin);
    registerForm.addEventListener('submit', handleRegister);
    sellForm.addEventListener('submit', handleSell);

    // Search and filter
    searchBtn.addEventListener('click', loadProducts);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') loadProducts();
    });
    categoryFilter.addEventListener('change', loadProducts);
    universityFilter.addEventListener('change', loadProducts);

    // Tabs
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            switchTab(tabId);
        });
    });

    // Payment modal
    document.getElementById('payment-sent-btn').addEventListener('click', handlePaymentSent);
}

function toggleMobileMenu() {
    navMenu.classList.toggle('active');
}

function showModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

function updateNavigation() {
    if (currentUser) {
        navAuth.style.display = 'none';
        navUser.style.display = 'flex';
        userName.textContent = currentUser.username;
    } else {
        navAuth.style.display = 'flex';
        navUser.style.display = 'none';
    }
}

async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            currentUser = data.user;
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            updateNavigation();
            hideModal('login-modal');
            showToast('Login successful!', 'success');
            loadProducts();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const phone = document.getElementById('reg-phone').value;
    const university = document.getElementById('reg-university').value;

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password, phone_number: phone, university })
        });

        const data = await response.json();

        if (response.ok) {
            currentUser = data.user;
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            updateNavigation();
            hideModal('register-modal');
            showToast('Registration successful!', 'success');
            loadProducts();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
}

function logout() {
    currentUser = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    updateNavigation();
    showToast('Logged out successfully', 'success');
    loadProducts();
}

async function handleSell(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showToast('Please login to sell items', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('title', document.getElementById('item-title').value);
    formData.append('description', document.getElementById('item-description').value);
    formData.append('price', document.getElementById('item-price').value);
    formData.append('category', document.getElementById('item-category').value);
    formData.append('condition', document.getElementById('item-condition').value);
    
    const imageFile = document.getElementById('item-image').files[0];
    if (imageFile) {
        formData.append('image', imageFile);
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/products', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json();

        if (response.ok) {
            showToast('Item listed successfully!', 'success');
            sellForm.reset();
            loadProducts();
            loadMyProducts();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
}

async function loadProducts() {
    showLoading(true);
    
    const search = searchInput.value;
    const category = categoryFilter.value;
    const university = universityFilter.value;

    let url = '/api/products?';
    const params = new URLSearchParams();
    
    if (search) params.append('search', search);
    if (category) params.append('category', category);
    if (university) params.append('university', university);
    
    url += params.toString();

    try {
        const response = await fetch(url);
        const products = await response.json();

        if (response.ok) {
            displayProducts(products, productsGrid);
        } else {
            showToast('Failed to load products', 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

function displayProducts(products, container) {
    if (products.length === 0) {
        container.innerHTML = '<div class="text-center"><p>No products found. Try adjusting your search criteria.</p></div>';
        return;
    }

    container.innerHTML = products.map(product => `
        <div class="product-card">
            ${product.image_url ? `<img src="${product.image_url}" alt="${product.title}" class="product-image">` : '<div class="product-image" style="background: #f8f9fa; display: flex; align-items: center; justify-content: center;"><i class="fas fa-image" style="font-size: 3rem; color: #ccc;"></i></div>'}
            <div class="product-info">
                <h3 class="product-title">${product.title}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-meta">
                    <span class="product-price">${product.price} ZMW</span>
                    <span class="product-category">${product.category}</span>
                </div>
                <p class="product-seller">Seller: ${product.username} (${product.university})</p>
                <div class="product-actions">
                    <button class="btn-buy" onclick="buyProduct(${product.id}, '${product.title}', ${product.price}, '${product.seller_phone}')">
                        <i class="fas fa-shopping-cart"></i>
                        Buy Now
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function buyProduct(productId, title, price, sellerPhone) {
    if (!currentUser) {
        showToast('Please login to buy items', 'error');
        return;
    }

    currentProduct = { id: productId, title, price, sellerPhone };
    
    document.getElementById('payment-item-title').textContent = title;
    document.getElementById('payment-amount').textContent = price;
    document.getElementById('payment-amount-display').textContent = price;
    document.getElementById('payment-phone').textContent = sellerPhone;
    
    showModal('payment-modal');
}

async function handlePaymentSent() {
    if (!currentProduct) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/transactions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                product_id: currentProduct.id,
                amount: currentProduct.price
            })
        });

        const data = await response.json();

        if (response.ok) {
            showToast('Transaction created! The seller will be notified.', 'success');
            hideModal('payment-modal');
            loadMyTransactions();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
}

async function loadMyProducts() {
    if (!currentUser) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/my-products', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const products = await response.json();

        if (response.ok) {
            displayProducts(products, myProductsGrid);
        } else {
            showToast('Failed to load your products', 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
}

async function loadMyTransactions() {
    if (!currentUser) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/my-transactions', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const transactions = await response.json();

        if (response.ok) {
            displayTransactions(transactions);
        } else {
            showToast('Failed to load transactions', 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
}

function displayTransactions(transactions) {
    if (transactions.length === 0) {
        transactionsList.innerHTML = '<div class="text-center"><p>No transactions found.</p></div>';
        return;
    }

    transactionsList.innerHTML = transactions.map(transaction => `
        <div class="transaction-item">
            <div class="transaction-info">
                <h4>${transaction.title}</h4>
                <p>Amount: ${transaction.amount} ZMW</p>
                <p>Status: <span class="transaction-status status-${transaction.status}">${transaction.status}</span></p>
                <p>Date: ${new Date(transaction.created_at).toLocaleDateString()}</p>
            </div>
            <div class="transaction-actions">
                ${transaction.status === 'pending' && transaction.seller_id === currentUser.id ? 
                    `<button class="btn btn-success" onclick="updateTransactionStatus(${transaction.id}, 'completed')">Mark Complete</button>
                     <button class="btn btn-outline" onclick="updateTransactionStatus(${transaction.id}, 'cancelled')">Cancel</button>` : 
                    ''
                }
            </div>
        </div>
    `).join('');
}

async function updateTransactionStatus(transactionId, status) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/transactions/${transactionId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        });

        const data = await response.json();

        if (response.ok) {
            showToast('Transaction status updated', 'success');
            loadMyTransactions();
        } else {
            showToast(data.error, 'error');
        }
    } catch (error) {
        showToast('Network error. Please try again.', 'error');
    }
}

function switchTab(tabId) {
    // Update tab buttons
    tabBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tabId) {
            btn.classList.add('active');
        }
    });

    // Update tab panes
    tabPanes.forEach(pane => {
        pane.classList.remove('active');
        if (pane.id === tabId) {
            pane.classList.add('active');
        }
    });

    // Load content based on tab
    if (tabId === 'my-products') {
        loadMyProducts();
    } else if (tabId === 'my-transactions') {
        loadMyTransactions();
    }
}

function showLoading(show) {
    loading.style.display = show ? 'block' : 'none';
}

function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 5000);
}

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Auto-hide mobile menu when clicking on links
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
    });
});

// Optimize for low network conditions
function optimizeForLowNetwork() {
    // Reduce image quality for faster loading
    const images = document.querySelectorAll('img');
    images.forEach(img => {
        img.loading = 'lazy';
    });
    
    // Add offline detection
    window.addEventListener('online', () => {
        showToast('Connection restored', 'success');
    });
    
    window.addEventListener('offline', () => {
        showToast('You are offline. Some features may not work.', 'warning');
    });
}

// Initialize optimizations
optimizeForLowNetwork();

