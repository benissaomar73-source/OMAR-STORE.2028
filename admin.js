document.addEventListener('DOMContentLoaded', () => {
    const addProductForm = document.getElementById('add-product-form');
    const manageProductsTbody = document.getElementById('manage-products-tbody');
    const inventoryTbody = document.getElementById('inventory-tbody');
    const inventorySummary = document.getElementById('inventory-summary');
    const logoutBtn = document.getElementById('logout-btn');
    const searchInput = document.getElementById('search-products-input');
    const initialStockInput = document.getElementById('product-initial-stock');
    let allProducts = [];

    /**
     * Fetches products from both the JSON file and localStorage.
     * @returns {Promise<Array>} A promise that resolves to a combined array of products.
     */
    async function fetchAllProducts() {
        let products = [];
        try {
            const response = await fetch('products.json');
            if (response.ok) {
                products = await response.json();
            } else {
                console.error(`HTTP error! status: ${response.status}`);
            }
        } catch (error) {
            console.error("Could not fetch products.json:", error);
        }
        const newProducts = JSON.parse(localStorage.getItem('newProducts')) || [];
        // Combine and return
        return [...products, ...newProducts];
    }

    /**
     * Renders the product management table.
     * @param {Array} products - The list of products to render.
     */
    function renderProductManagementTable(products) {
        if (!manageProductsTbody) return;
        manageProductsTbody.innerHTML = '';

        // Sort products by ID for a consistent order
        products.sort((a, b) => a.id - b.id);

        products.forEach(product => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${product.id}</td>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>$${product.price.toFixed(2)}</td>
                <td>
                    <button class="btn-delete" data-id="${product.id}">Delete</button>
                </td>
            `;
            manageProductsTbody.appendChild(row);
        });
    }

    function renderInventoryTable(products) {
        if (!inventoryTbody) return;
        inventoryTbody.innerHTML = '';
        const soldTotals = window.Inventory.getSoldTotals();
        let trackedCount = 0;
        let lowStockCount = 0;
        let untrackedCount = 0;
        let totalOnHand = 0;

        products.slice().sort((a, b) => a.id - b.id).forEach(product => {
            const stock = window.Inventory.getStock(product.id);
            const sold = soldTotals[product.id] || 0;
            const status = stock === null
                ? 'Not set'
                : stock === 0
                    ? 'Out of stock'
                    : stock <= 5
                        ? 'Low stock'
                        : 'In stock';
            if (stock === null) untrackedCount++;
            else {
                trackedCount++;
                totalOnHand += stock;
                if (stock <= 5) lowStockCount++;
            }

            const row = document.createElement('tr');
            const values = [product.id, product.name, stock === null ? 'Not set' : stock, sold, status];
            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement('td');
            const form = document.createElement('form');
            form.className = 'inventory-receive-form';
            form.dataset.productId = product.id;
            const input = document.createElement('input');
            input.type = 'number';
            input.min = '1';
            input.step = '1';
            input.required = true;
            input.setAttribute('aria-label', `Units received for ${product.name}`);
            const button = document.createElement('button');
            button.type = 'submit';
            button.className = 'btn-action';
            button.textContent = stock === null ? 'Set stock' : 'Receive';
            form.append(input, button);
            actionCell.appendChild(form);
            row.appendChild(actionCell);
            inventoryTbody.appendChild(row);
        });

        if (inventorySummary) {
            inventorySummary.textContent =
                `${trackedCount} tracked · ${totalOnHand} units on hand · ${lowStockCount} low or out of stock · ${untrackedCount} not initialized`;
        }
    }

    /**
     * Handles the submission of the add product form.
     */
    if (addProductForm) {
        addProductForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const name = document.getElementById('product-name').value;
            const price = parseFloat(document.getElementById('product-price').value);
            const category = document.getElementById('product-category').value;
            const imageFile = document.getElementById('product-image').files[0];
            const initialStockValue = initialStockInput.value.trim();
            const initialStock = initialStockValue === '' ? null : Number(initialStockValue);

            if (!name || !price || !category || !imageFile ||
                (initialStock !== null && (!Number.isInteger(initialStock) || initialStock < 0))) {
                alert('Please complete the required fields and enter a whole-number initial stock of zero or more.');
                return;
            }

            const reader = new FileReader();
            reader.readAsDataURL(imageFile);
            reader.onload = async () => {
                const imageBase64 = reader.result;

                // We already have all products, so we can calculate the next ID
                const nextId = allProducts.length > 0 ? Math.max(...allProducts.map(p => p.id)) + 1 : 0;

                const newProduct = {
                    id: nextId,
                    name: name,
                    price: price,
                    category: category,
                    img: imageBase64,
                    rating: 0,
                    rating_count: 0
                };

                let newProducts = JSON.parse(localStorage.getItem('newProducts')) || [];
                newProducts.push(newProduct);
                localStorage.setItem('newProducts', JSON.stringify(newProducts));
                if (initialStock !== null) {
                    window.Inventory.setInitialStock(nextId, initialStock);
                }

                alert('Product added successfully!');
                addProductForm.reset();
                
                // Refresh the product list and table
                await init();
            };
            reader.onerror = () => {
                alert('Failed to read image file.');
                console.error('FileReader error:', reader.error);
            };
        });
    }

    /**
     * Deletes a product. This only works for products stored in localStorage.
     * @param {number} id - The ID of the product to delete.
     */
    async function deleteProduct(id) {
        let newProducts = JSON.parse(localStorage.getItem('newProducts')) || [];
        const initialLength = newProducts.length;
        newProducts = newProducts.filter(product => product.id !== id);

        if (newProducts.length < initialLength) {
            localStorage.setItem('newProducts', JSON.stringify(newProducts));
            alert('Product deleted successfully.');
            // Refresh the view
            await init();
        } else {
            // If the product was from the original JSON, we can't delete it from the client-side.
            alert('This product is from the base catalog and cannot be deleted from here.');
        }
    }

    // Event delegation for delete buttons
    if (manageProductsTbody) {
        manageProductsTbody.addEventListener('click', (event) => {
            if (event.target.classList.contains('btn-delete')) {
                const productId = parseInt(event.target.dataset.id, 10);
                if (confirm(`Are you sure you want to delete product with ID ${productId}?`)) {
                    deleteProduct(productId);
                }
            }
        });
    }

    if (inventoryTbody) {
        inventoryTbody.addEventListener('submit', event => {
            if (!event.target.classList.contains('inventory-receive-form')) return;
            event.preventDefault();
            const productId = Number(event.target.dataset.productId);
            const quantity = Number(event.target.querySelector('input').value);
            try {
                window.Inventory.receiveStock(productId, quantity);
                renderInventoryTable(allProducts);
            } catch (error) {
                alert(error.message);
            }
        });
    }

    /**
     * Main initialization function.
     */
    async function init() {
        allProducts = await fetchAllProducts();
        renderProductManagementTable(allProducts);
        renderInventoryTable(allProducts);
    }

    // Event listener for the search input
    if (searchInput) {
        searchInput.addEventListener('input', (event) => {
            const searchTerm = event.target.value.toLowerCase().trim();

            if (searchTerm === '') {
                // If search is empty, render all products
                renderProductManagementTable(allProducts);
                return;
            }

            const filteredProducts = allProducts.filter(product => {
                // Check against product name, ID, and category
                return product.name.toLowerCase().includes(searchTerm) ||
                       product.id.toString().includes(searchTerm) ||
                       product.category.toLowerCase().includes(searchTerm);
            });
            renderProductManagementTable(filteredProducts);
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            // Clear the authentication flag from sessionStorage
            sessionStorage.removeItem('isAdminAuthenticated');
            alert('You have been logged out.');
            // Redirect to the homepage
            window.location.href = 'index.html';
        });
    }

    window.addEventListener('storage', event => {
        if ((event.key === 'inventoryData' || event.key === 'orders') && allProducts.length > 0) {
            renderInventoryTable(allProducts);
        }
    });

    init();
});