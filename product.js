document.addEventListener('DOMContentLoaded', () => {
    const productDetailContainer = document.getElementById('product-detail-container');
    const relatedProductsSection = document.getElementById('related-products-section');
    const relatedProductsContainer = document.getElementById('related-products-container');

    let allProducts = [];
    let allOrders = [];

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
            }
        } catch (error) {
            console.error("Could not fetch products.json:", error);
        }
        const newProducts = JSON.parse(localStorage.getItem('newProducts')) || [];
        return [...products, ...newProducts];
    }

    /**
     * Fetches all orders from localStorage.
     * @returns {Array} An array of order objects.
     */
    function fetchAllOrders() {
        return JSON.parse(localStorage.getItem('orders')) || [];
    }

    /**
     * Gets the product ID from the URL query parameter.
     * @returns {number|null} The product ID or null if not found.
     */
    function getProductIdFromURL() {
        const params = new URLSearchParams(window.location.search);
        const id = params.get('id');
        return id ? parseInt(id, 10) : null;
    }

    /**
     * Renders the main product's details.
     * @param {object} product - The product to display.
     */
    function renderProductDetails(product) {
        if (!product) {
            productDetailContainer.innerHTML = '<p>Product not found.</p>';
            return;
        }

        const stock = window.Inventory.getStock(product.id);
        const unavailable = stock === 0;
        productDetailContainer.innerHTML = `
            <div class="product-detail-image">
                <img src="${product.img}" alt="${product.name}">
            </div>
            <div class="product-detail-info">
                <h2>${product.name}</h2>
                <div class="price-container">
                    <span class="price">$${product.price.toFixed(2)}</span>
                    ${product.old_price ? `<span class="old-price">$${product.old_price.toFixed(2)}</span>` : ''}
                </div>
                <p class="product-description">
                    This is a great product. More details can be added here, like specifications, features, and reviews.
                    Category: ${product.category}
                </p>
                <p class="product-stock-status">${stock === null ? 'Stock availability confirmed at checkout' : unavailable ? 'Out of stock' : `${stock} in stock`}</p>
                <button class="btn-add-cart" data-product-id="${product.id}" ${unavailable ? 'disabled' : ''}>${unavailable ? 'Out of Stock' : 'Add to Cart'}</button>
            </div>
        `;
    }

    /**
     * This is the "Relativity Circuit". It analyzes orders to find co-purchased products.
     * @param {number} currentProductId - The ID of the product being viewed.
     */
    function findAndRenderRelatedProducts(currentProductId) {
        const coPurchasedCounts = {}; // { productId: count }

        // Find all orders containing the current product
        const relevantOrders = allOrders.filter(order =>
            order.items.some(item => item.id === currentProductId)
        );

        // Go through those orders and count other products
        relevantOrders.forEach(order => {
            // Check if the order has more than one item to be a "co-purchase"
            if (order.items.length > 1) {
                order.items.forEach(item => {
                    if (item.id !== currentProductId) {
                        coPurchasedCounts[item.id] = (coPurchasedCounts[item.id] || 0) + 1;
                    }
                });
            }
        });

        // Sort the co-purchased products by frequency
        const sortedRelatedIds = Object.keys(coPurchasedCounts)
            .sort((a, b) => coPurchasedCounts[b] - coPurchasedCounts[a])
            .map(id => parseInt(id, 10));

        if (sortedRelatedIds.length === 0) {
            return; // No related products found
        }

        // Get the top 4 related products
        const topRelatedProducts = sortedRelatedIds
            .slice(0, 4)
            .map(id => allProducts.find(p => p.id === id))
            .filter(p => p); // Filter out any undefined products

        if (topRelatedProducts.length > 0) {
            renderRelatedProducts(topRelatedProducts);
            relatedProductsSection.style.display = 'block';
        }
    }

    /**
     * Renders the related products into their container.
     * @param {Array} products - An array of related product objects.
     */
    function renderRelatedProducts(products) {
        relatedProductsContainer.innerHTML = '';
        products.forEach(product => {
            const stock = window.Inventory.getStock(product.id);
            const unavailable = stock === 0;
            const productElement = document.createElement('div');
            productElement.classList.add('product');
            productElement.dataset.productId = product.id;

            productElement.innerHTML = `
                <a href="product.html?id=${product.id}" class="product-image-link">
                    <img src="${product.img}" alt="${product.name}">
                </a>
                <h3>${product.name}</h3>
                <div class="price-container">
                    <span class="price">$${product.price.toFixed(2)}</span>
                </div>
                <div class="buttons-container">
                    <button class="btn-add-cart" data-product-id="${product.id}" ${unavailable ? 'disabled' : ''}>${unavailable ? 'Out of Stock' : 'Add to Cart'}</button>
                </div>
            `;
            relatedProductsContainer.appendChild(productElement);
        });
    }

    /**
     * Adds a product to the cart and redirects to checkout.
     * @param {number} productId - The ID of the product to add.
     */
    function addToCart(productId) {
        let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
        const existingItem = cartItems.find(item => item.id === productId);
        const requestedQuantity = (existingItem ? existingItem.quantity : 0) + 1;
        const stock = window.Inventory.getStock(productId);
        if (stock !== null && requestedQuantity > stock) {
            alert(`Only ${stock} unit(s) of this product remain in stock.`);
            return;
        }

        if (existingItem) {
            existingItem.quantity++;
        } else {
            cartItems.push({ id: productId, quantity: 1 });
        }

        localStorage.setItem('cartItems', JSON.stringify(cartItems));
        window.location.href = 'checkout.html';
    }

    /**
     * Main initialization function.
     */
    async function init() {
        const productId = getProductIdFromURL();
        if (productId === null) {
            productDetailContainer.innerHTML = '<p>No product specified.</p>';
            return;
        }

        [allProducts, allOrders] = await Promise.all([fetchAllProducts(), fetchAllOrders()]);

        const currentProduct = allProducts.find(p => p.id === productId);

        renderProductDetails(currentProduct);
        findAndRenderRelatedProducts(productId);

        // Add event listener for "Add to Cart" buttons
        document.querySelector('main').addEventListener('click', (event) => {
            if (event.target.classList.contains('btn-add-cart')) {
                const id = parseInt(event.target.dataset.productId, 10);
                addToCart(id);
            }
        });
    }

    init();
});