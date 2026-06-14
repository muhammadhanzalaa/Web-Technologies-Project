const API_URL = 'http://localhost:3000/products';
const ORDERS_URL = 'http://localhost:3000/orders';

const inventorySection = document.getElementById('inventorySection');
const ordersSection = document.getElementById('ordersSection');
const showInventoryBtn = document.getElementById('showInventoryBtn');
const showOrdersBtn = document.getElementById('showOrdersBtn');
const ordersCountBadge = document.getElementById('ordersCountBadge');

const adminTableBody = document.getElementById('adminTableBody');
const ordersTableBody = document.getElementById('ordersTableBody');
const adminProductForm = document.getElementById('adminProductForm');
const productIdInput = document.getElementById('productId');
const formTitle = document.getElementById('formTitle');
const submitFormBtn = document.getElementById('submitFormBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');

const statTotalItems = document.getElementById('statTotalItems');
const statTotalValue = document.getElementById('statTotalValue');
const statCategories = document.getElementById('statCategories');

const prodCategoryDropdown = document.getElementById('prodCategory');
const toggleNewCatBtn = document.getElementById('toggleNewCatBtn');
const newCategoryWrapper = document.getElementById('newCategoryWrapper');
const newCategoryInput = document.getElementById('newCategoryInput');
const saveNewCatBtn = document.getElementById('saveNewCatBtn');
const cancelNewCatBtn = document.getElementById('cancelNewCatBtn');

// Dashboard Tab Switching Navigation Configuration
showInventoryBtn.addEventListener('click', () => {
    inventorySection.classList.remove('d-none');
    ordersSection.classList.add('d-none');
    showInventoryBtn.classList.add('nav-btn-active');
    showOrdersBtn.classList.remove('nav-btn-active');
});

showOrdersBtn.addEventListener('click', () => {
    inventorySection.classList.add('d-none');
    ordersSection.classList.remove('d-none');
    showInventoryBtn.classList.remove('nav-btn-active');
    showOrdersBtn.classList.add('nav-btn-active');
});

// Main Dashboard Async Data Sync Routine
async function loadAdminDashboard() {
    try {
        const [prodResponse, orderResponse] = await Promise.all([
            fetch(API_URL),
            fetch(ORDERS_URL)
        ]);

        if (!prodResponse.ok || !orderResponse.ok) throw new Error('Data Sync Unverified');

        const productsData = await prodResponse.json();
        const ordersData = await orderResponse.json();

        buildInteractiveTableRows(productsData);
        computeCalculatedMetrics(productsData);
        buildOrdersTableRows(ordersData);

    } catch (error) {
        adminTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted fw-bold py-3">⚠️ Connection Refused! Check Server.</td></tr>';
        ordersTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted fw-bold py-3">⚠️ Connection Refused!</td></tr>';
    }
}

// Build Products Table Rows
function buildInteractiveTableRows(products) {
    if (!products || products.length === 0) {
        adminTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">Your database inventory is completely empty.</td></tr>';
        return;
    }
    adminTableBody.innerHTML = ''; 

    products.forEach(item => {
        const rowHTML = `
            <tr>
                <td><img src="${item.image}" style="width: 50px; height: 50px; object-fit: cover;" class="rounded border shadow-sm"></td>
                <td class="fw-bold text-dark">${item.name}</td>
                <td><span class="badge bg-secondary">${item.category}</span></td>
                <td class="fw-bold text-success">Rs. ${item.price}</td>
                <td class="text-center">
                    <button type="button" class="btn btn-sm btn-warning me-1 fw-bold shadow-sm" onclick="triggerEditMode('${item.id}', '${item.name}', ${item.price}, '${item.category}', '${item.image}')">✏️ Edit</button>
                    <button type="button" class="btn btn-sm btn-danger fw-bold shadow-sm" onclick="killDatabaseEntry('${item.id}')">🗑️ Delete</button>
                </td>
            </tr>
        `;
        adminTableBody.innerHTML += rowHTML;
    });
}

// Compute Metrics Counters
function computeCalculatedMetrics(products) {
    if (!products || products.length === 0) {
        statTotalItems.innerText = "0"; statTotalValue.innerText = "Rs. 0"; statCategories.innerText = "0";
        return;
    }
    statTotalItems.innerText = products.length;

    let netFinancialWorth = 0;
    products.forEach(p => { netFinancialWorth += Number(p.price || 0); });
    statTotalValue.innerText = `Rs. ${netFinancialWorth}`;

    const distinctSetGroup = new Set(products.map(p => p.category).filter(Boolean));
    statCategories.innerText = distinctSetGroup.size;

    distinctSetGroup.forEach(categoryToken => {
        let matchingOptionFound = false;
        for (let idx = 0; idx < prodCategoryDropdown.options.length; idx++) {
            if (prodCategoryDropdown.options[idx].value === categoryToken) { matchingOptionFound = true; break; }
        }
        if (!matchingOptionFound && categoryToken) {
            const extraCategoryNode = document.createElement('option');
            extraCategoryNode.value = categoryToken; extraCategoryNode.innerText = categoryToken;
            prodCategoryDropdown.appendChild(extraCategoryNode);
        }
    });
}

// Render Incoming Orders Logging Grid Table Matrix (FIXED INTERFACE KEY MAPPING)
function buildOrdersTableRows(orders) {
    ordersCountBadge.innerText = orders.length;

    if (!orders || orders.length === 0) {
        ordersTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">No incoming customer orders found.</td></tr>';
        return;
    }
    ordersTableBody.innerHTML = '';

    orders.forEach(order => {
        // Strict explicit extraction targeting the actual product item title payload
        const displayProductName = order.productName || order.title || 'Cart Item Bundle';

        const rowHTML = `
            <tr>
                <td><strong class="text-primary">#ORD-${order.id}</strong></td>
                <td>
                    <div class="fw-bold text-dark">${order.fullName || order.name || 'N/A'}</div>
                    <small class="text-muted d-block">${order.emailAddress || order.email || 'N/A'}</small>
                    <small class="text-muted d-block">${order.phoneNumber || order.phone || 'N/A'}</small>
                </td>
                <td>
                    <div class="text-wrap" style="max-width: 250px;">${order.shippingAddress || order.address || 'N/A'}</div>
                    <small class="fw-bold text-secondary text-uppercase">${order.city || ''}</small>
                </td>
                <td><span class="badge bg-dark px-2 py-1">${displayProductName}</span></td>
                <td class="text-center">
                    <button type="button" class="btn btn-sm btn-outline-danger fw-bold shadow-sm" onclick="deleteOrderEntry('${order.id}')">🗑️ Complete</button>
                </td>
            </tr>
        `;
        ordersTableBody.innerHTML += rowHTML;
    });
}

window.deleteOrderEntry = async function(id) {
    if (confirm("Mark this order as complete/processed?")) {
        try {
            const res = await fetch(`${ORDERS_URL}/${id}`, { method: 'DELETE' });
            if(res.ok) loadAdminDashboard();
        } catch (err) { alert('Operation error.'); }
    }
}

// Submit Form Structure Handlers
adminProductForm.addEventListener('submit', async (eventToken) => {
    eventToken.preventDefault(); 

    const activeRecordId = productIdInput.value;
    const name = document.getElementById('prodName').value.trim();
    const price = Number(document.getElementById('prodPrice').value);
    const category = prodCategoryDropdown.value;
    const image = document.getElementById('prodImage').value.trim();

    const transmissionPayload = { name, price, category, image };

    try {
        if (activeRecordId === '') {
            await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(transmissionPayload)
            });
        } else {
            await fetch(`${API_URL}/${activeRecordId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(transmissionPayload)
            });
            deactivateEditMode(); 
        }
        adminProductForm.reset(); 
        loadAdminDashboard();    
    } catch (err) { alert('Mutation aborted.'); }
});

// Trigger Update State Management
window.triggerEditMode = function(id, name, price, category, image) {
    productIdInput.value = id;
    document.getElementById('prodName').value = name;
    document.getElementById('prodPrice').value = price;
    
    let optionMatched = false;
    for(let i=0; i < prodCategoryDropdown.options.length; i++) {
        if(prodCategoryDropdown.options[i].value === category) { optionMatched = true; break; }
    }
    if(!optionMatched) {
        const temporaryNode = document.createElement('option');
        temporaryNode.value = category; temporaryNode.innerText = category;
        prodCategoryDropdown.appendChild(temporaryNode);
    }
    
    prodCategoryDropdown.value = category;
    document.getElementById('prodImage').value = image;

    formTitle.innerText = '✏️ Edit Product Mode';
    submitFormBtn.innerText = 'Update Product Details';
    submitFormBtn.className = 'btn btn-sm btn-warning w-100 fw-bold shadow-sm';
    cancelEditBtn.classList.remove('d-none'); 
}

function deactivateEditMode() {
    productIdInput.value = '';
    adminProductForm.reset();
    formTitle.innerText = '➕ Add New Product';
    submitFormBtn.innerText = 'Save Product';
    submitFormBtn.className = 'btn btn-sm btn-secondary w-100 fw-bold shadow-sm';
    cancelEditBtn.classList.add('d-none');
}
cancelEditBtn.addEventListener('click', deactivateEditMode);

window.killDatabaseEntry = function(id) {
    if (confirm("Are you sure you want to delete this item permanently?")) {
        fetch(`${API_URL}/${id}`, { method: 'DELETE' }).then(res => { if(res.ok) loadAdminDashboard(); });
    }
}

// Custom runtime widget category entry setup
toggleNewCatBtn.addEventListener('click', () => { newCategoryWrapper.classList.remove('d-none'); newCategoryInput.focus(); });
cancelNewCatBtn.addEventListener('click', () => { newCategoryInput.value = ''; newCategoryWrapper.classList.add('d-none'); });
saveNewCatBtn.addEventListener('click', () => {
    const freshInputString = newCategoryInput.value.trim();
    if (freshInputString === '') return;

    const stylizedCategoryToken = freshInputString.charAt(0).toUpperCase() + freshInputString.slice(1);
    let duplicate = false;
    for (let c = 0; c < prodCategoryDropdown.options.length; c++) {
        if (prodCategoryDropdown.options[c].value === stylizedCategoryToken) { duplicate = true; break; }
    }

    if (!duplicate) {
        const runtimeNode = document.createElement('option');
        runtimeNode.value = stylizedCategoryToken; runtimeNode.innerText = stylizedCategoryToken;
        prodCategoryDropdown.appendChild(runtimeNode);
    }
    prodCategoryDropdown.value = stylizedCategoryToken;
    newCategoryInput.value = '';
    newCategoryWrapper.classList.add('d-none');
});

loadAdminDashboard();