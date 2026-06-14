const PRODUCTS_API = 'http://localhost:3000/products';
const ORDERS_API = 'http://localhost:3000/orders';

const productsGridContainer = document.getElementById('productsGridContainer');
const categoryFilterDropdown = document.getElementById('categoryFilter');
const customerCheckoutForm = document.getElementById('customerCheckoutForm');
const orderProductNameField = document.getElementById('orderProductName');
const orderFormAnchor = document.getElementById('orderFormAnchor');

let localGlobalProductsArray = [];

// Initialize Store Engine
async function initializeStorefrontEngine() {
    try {
        const networkResponse = await fetch(PRODUCTS_API);
        if(!networkResponse.ok) throw new Error('Data Sync Issue');
        
        localGlobalProductsArray = await networkResponse.json();
        
        generateFilterCategories(localGlobalProductsArray);
        renderStoreCards(localGlobalProductsArray);
    } catch(err) {
        productsGridContainer.innerHTML = '<div class="text-center text-muted fw-bold py-5">⚠️ Error connecting to server. Is JSON-Server online?</div>';
    }
}

// Generate Cards dynamic loop Matrix
function renderStoreCards(products) {
    if(!products || products.length === 0) {
        productsGridContainer.innerHTML = '<div class="text-center text-muted py-5">No items found matching this selection.</div>';
        return;
    }
    productsGridContainer.innerHTML = '';

    products.forEach(item => {
        const layoutColumnCardNode = document.createElement('div');
        layoutColumnCardNode.className = 'col-sm-6 col-md-4 col-lg-3 d-flex';
        
        layoutColumnCardNode.innerHTML = `
            <div class="product-card d-flex flex-column justify-content-between p-3 w-100 text-start">
                <div>
                    <img src="${item.image}" class="product-img rounded mb-3" alt="${item.name}">
                    <span class="badge bg-secondary mb-2 small">${item.category}</span>
                    <h5 class="fw-bold text-dark mb-1">${item.name}</h5>
                    <p class="text-success fw-bold m-0">Rs. ${item.price}</p>
                </div>
                <button type="button" class="btn btn-sm btn-outline-dark w-100 fw-bold mt-3 shadow-sm" onclick="bindProductToCheckoutForm('${item.name.replace(/'/g, "\\'")}')">🛒 Buy Now</button>
            </div>
        `;
        productsGridContainer.appendChild(layoutColumnCardNode);
    });
}

// Shopify Dynamic Auto-Fill & Scroll Logic
window.bindProductToCheckoutForm = function(productName) {
    orderProductNameField.value = productName;
    orderFormAnchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
    orderProductNameField.classList.add('is-valid');
    setTimeout(() => orderProductNameField.classList.remove('is-valid'), 1500);
}

// Filter engine compiling
function generateFilterCategories(products) {
    const distinctSetGroup = new Set(products.map(p => p.category).filter(Boolean));
    distinctSetGroup.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat; opt.innerText = cat;
        categoryFilterDropdown.appendChild(opt);
    });
}

categoryFilterDropdown.addEventListener('change', (e) => {
    const activeSelection = e.target.value;
    if(activeSelection === 'all') {
        renderStoreCards(localGlobalProductsArray);
    } else {
        const filteredArray = localGlobalProductsArray.filter(p => p.category === activeSelection);
        renderStoreCards(filteredArray);
    }
});

// Checkout Order Submission (POST)
customerCheckoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const productName = orderProductNameField.value;
    const fullName = document.getElementById('custName').value.trim();
    const emailAddress = document.getElementById('custEmail').value.trim();
    const phoneNumber = document.getElementById('custPhone').value.trim();
    const shippingAddress = document.getElementById('custAddress').value.trim();
    const city = document.getElementById('custCity').value;

    if(!productName || productName.includes('Please click')) {
        alert('Please select a product from the catalog grid map first!');
        return;
    }

    const orderPayloadDataPackage = { productName, fullName, emailAddress, phoneNumber, shippingAddress, city };

    try {
        const postResponse = await fetch(ORDERS_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderPayloadDataPackage)
        });

        if(postResponse.ok) {
            alert(`🎉 Order Placed Successfully for ${productName}! Thank you.`);
            customerCheckoutForm.reset();
            orderProductNameField.value = '';
        } else {
            alert('Server rejected submission log package.');
        }
    } catch (error) {
        alert('Communication channel error.');
    }
});

initializeStorefrontEngine();