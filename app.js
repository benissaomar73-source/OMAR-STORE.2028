document.addEventListener('DOMContentLoaded', () => {
    const mobilesContainer = document.getElementById('mobiles-container');
    const electronicsContainer = document.getElementById('electronics-container');
    const appliancesContainer = document.getElementById('appliances-container');
    const priceFilter = document.getElementById('price-filter');
    const priceValue = document.getElementById('price-value');
    const allProductSections = document.getElementById('product-categories'); // Parent for event delegation
    let allProducts = []; // To store all products after fetching

    
    /**
     * Fetches product data from the JSON file.
     * @returns {Promise<Array>} A promise that resolves to an array of products.
     */
    async function fetchProducts() {
        try {
            const response = await fetch('products.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const products = await response.json();
            return products;
        } catch (error) {
            console.error("Could not fetch products:", error);
            return []; // Return an empty array on error
        }
    }

    /**
     * Fetches all orders from localStorage.
     * @returns {Array} An array of order objects.
     */
    function fetchAllOrders() {
        return JSON.parse(localStorage.getItem('orders')) || [];
    }

    /**
     * Calculates total quantity sold for each product.
     * @param {Array} orders - An array of all order objects.
     * @returns {object} An object mapping product ID to quantity sold.
     */
    function calculateProductSales(orders) {
        const sales = {}; // { productId: quantity }
        orders.forEach(order => {
            if (['cancelled', 'canceled', 'refunded'].includes(String(order.status || '').toLowerCase())) return;
            order.items.forEach(item => {
                sales[item.id] = (sales[item.id] || 0) + item.quantity;
            });
        });
        return sales;
    }

    /**
     * Creates the HTML for the price, showing a discount if old_price exists.
     * @param {object} product - The product object.
     * @returns {string} The HTML string for the price.
     */
    function getPriceHTML(product) {
        if (product.old_price && product.old_price > product.price) {
            return `
                <span class="price">$${product.price.toFixed(2)}</span>
                <span class="old-price">$${product.old_price.toFixed(2)}</span>
            `;
        }
        return `<span class="price">$${product.price.toFixed(2)}</span>`;
    }

    
    /**
     * Creates the HTML for star ratings.
     * @param {object} product - The product object.
     * @returns {string} The HTML string for the rating.
     */
    function getRatingHTML(product) {
        // Get user ratings from localStorage
        const userRatings = JSON.parse(localStorage.getItem('userRatings')) || {};
        // Check if there's a user rating for this product, otherwise use the default
        const currentRating = userRatings[product.id] !== undefined ? userRatings[product.id] : Math.round(product.rating || 0);
    
        let starsHTML = '';
        for (let i = 1; i <= 5; i++) {
            // Add 'active' class to stars up to the current rating
            const starClass = i <= currentRating ? 'star active' : 'star';
            // Each star is a clickable element with data attributes
            starsHTML += `<span class="${starClass}" data-product-id="${product.id}" data-star-value="${i}">★</span>`;
        }
    
        // The rating count from the original data can still be displayed
        const ratingCountHTML = product.rating_count !== undefined ? `<span class="rating-count">(${product.rating_count})</span>` : '';
    
        return `
            <div class="rating-container">
                <div class="stars" data-product-id="${product.id}">${starsHTML}</div>
                ${ratingCountHTML}
            </div>
        `;
    }

    /**
     * Renders a list of products into a specific container.
     * @param {Array} products - An array of product objects to render.
     * @param {HTMLElement} container - The DOM element to render into.
     * @param {object} salesData - An object mapping product ID to quantity sold.
     * @param {number} maxSold - The highest quantity sold among all products.
     */
    function renderProducts(products, container, salesData = {}, maxSold = 0) {
        if (!container) {
            // This can happen if a category has no products, which is fine.
            return;
        }

        container.innerHTML = ''; // Clear existing content

        products.forEach(product => {
            const productElement = document.createElement('div');
            productElement.classList.add('product');
            // Add a data attribute to uniquely identify the product element
            productElement.dataset.productId = product.id;

            const quantitySold = salesData[product.id] || 0;
            const barWidth = maxSold > 0 ? (quantitySold / maxSold) * 100 : 0;
            const stock = window.Inventory.getStock(product.id);
            const unavailable = stock === 0;

            const statsBarHTML = `
                <div class="product-stats">
                    <div class="stats-bar-label">
                        <span>Sold: ${quantitySold}</span>
                    </div>
                    <div class="stats-bar-container">
                        <div class="stats-bar" style="width: ${barWidth}%;"></div>
                    </div>
                </div>
            `;

            productElement.innerHTML = `
                <a href="product.html?id=${product.id}" class="product-image-link">
                    <img src="${product.img}" alt="${product.name}">
                </a>
                <h3>${product.name}</h3>
                ${statsBarHTML}
                <div class="price-container">${getPriceHTML(product)}</div>
                ${getRatingHTML(product)}
                <div class="buttons-container">
                    <button class="btn-add-cart" data-lang-key="add_to_cart" ${unavailable ? 'disabled' : ''}>${unavailable ? 'Out of Stock' : 'Add to Cart'}</button>
                </div>
            `;
            container.appendChild(productElement);
        });
    }

    /**
     * Renders sales performance charts on the homepage.
     * @param {Array} allProducts - The full list of product objects.
     * @param {object} productSales - An object mapping product ID to quantity sold.
     */
    function renderSalesPerformanceCharts(allProducts, productSales) {
        const topSellingCanvas = document.getElementById('top-selling-chart');
        const noSalesList = document.getElementById('no-sales-list');

        if (!topSellingCanvas || !noSalesList) return;

        // --- Top Selling Products Chart ---
        const soldProducts = Object.keys(productSales).map(id => {
            const product = allProducts.find(p => p.id === parseInt(id, 10));
            return {
                name: product ? product.name : `ID: ${id}`,
                quantity: productSales[id],
                price: product ? product.price : 0
            };
        });

        // Sort by quantity, take top 5, and reverse for horizontal chart display
        const top5Sold = soldProducts.sort((a, b) => b.quantity - a.quantity).slice(0, 5).reverse();

        if (top5Sold.length > 0) {
            new Chart(topSellingCanvas, {
                type: 'bar',
                data: {
                    labels: top5Sold.map(p => p.name),
                    datasets: [{
                        label: 'Quantity Sold',
                        data: top5Sold.map(p => p.quantity),
                        backgroundColor: 'rgba(42, 157, 143, 0.6)',
                        borderColor: 'var(--primary-color)',
                        borderWidth: 1
                    }]
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const product = top5Sold[context.dataIndex];
                                    return ` Sold: ${product.quantity} | Price: $${product.price.toFixed(2)}`;
                                }
                            }
                        }
                    },
                    scales: { x: { beginAtZero: true } }
                }
            });
        }

        // --- Products With No Sales List ---
        const noSalesProducts = allProducts.filter(p => !productSales.hasOwnProperty(p.id));

        noSalesList.innerHTML = '';
        if (noSalesProducts.length > 0) {
            noSalesProducts.forEach(product => {
                const li = document.createElement('li');
                li.textContent = `${product.name} (Price: $${product.price.toFixed(2)})`;
                noSalesList.appendChild(li);
            });
        } else {
            noSalesList.innerHTML = '<li>All products have at least one sale!</li>';
        }
    }

    /**
     * Filters products by category and renders them into their respective containers.
     * @param {Array} products - The full list of products.
     * @param {number|null} maxPrice - The maximum price to filter by.
     * @param {object} salesData - An object mapping product ID to quantity sold.
     * @param {number} maxSold - The highest quantity sold among all products.
     */
    function renderCategorizedProducts(products, maxPrice = null, salesData = {}, maxSold = 0) {
        let filteredProducts = products;
        if (maxPrice !== null) {
            filteredProducts = products.filter(p => p.price <= maxPrice);
        }

        const mobiles = filteredProducts.filter(p => p.category === 'mobiles');
        const electronics = filteredProducts.filter(p => p.category === 'electronics');
        const appliances = filteredProducts.filter(p => p.category === 'appliances');

        renderProducts(mobiles, mobilesContainer, salesData, maxSold);
        renderProducts(electronics, electronicsContainer, salesData, maxSold);
        renderProducts(appliances, appliancesContainer, salesData, maxSold);
    }
    /**
     * Handles click events on the product container, delegating for delete buttons.
     */
    if (allProductSections) {
        allProductSections.addEventListener('click', (event) => {
            const target = event.target;
            if (target.classList.contains('btn-add-cart')) {
                const productElement = target.closest('.product');
                const productId = parseInt(productElement.dataset.productId, 10);
                addToCart(productId);
            } else if (target.classList.contains('star')) {
                const productId = parseInt(target.dataset.productId, 10);
                const ratingValue = parseInt(target.dataset.starValue, 10);
                handleRating(productId, ratingValue);
            }
        });
    }

    /**
     * Handles saving the user's rating and updating the UI.
     * @param {number} productId - The ID of the product being rated.
     * @param {number} ratingValue - The rating value (1-5).
     */
    function handleRating(productId, ratingValue) {
        let userRatings = JSON.parse(localStorage.getItem('userRatings')) || {};
        userRatings[productId] = ratingValue;
        localStorage.setItem('userRatings', JSON.stringify(userRatings));

        // Update the star display for the specific product
        updateStarDisplay(productId, ratingValue);
    }

    /**
     * Updates the visual state of stars for a product without a full re-render.
     * @param {number} productId - The ID of the product to update.
     * @param {number} ratingValue - The new rating value.
     */
    function updateStarDisplay(productId, ratingValue) {
        // This can select multiple star displays if a product were to appear more than once
        const starContainers = document.querySelectorAll(`.stars[data-product-id="${productId}"]`);
        starContainers.forEach(container => {
            const stars = container.querySelectorAll('.star');
            stars.forEach(star => {
                const starValue = parseInt(star.dataset.starValue, 10);
                star.classList.toggle('active', starValue <= ratingValue);
            });
        });
    }

    /**
     * Adds a product to the cart in localStorage.
     * @param {number} productId - The ID of the product to add.
     */
    function addToCart(productId) {
        const isAdmin = sessionStorage.getItem('isAdmin') === 'true';
        const cartKey = isAdmin ? 'adminCartItems' : 'cartItems';
        const redirectUrl = isAdmin ? 'admin-invoice.html' : 'checkout.html';

        let cartItems = JSON.parse(localStorage.getItem(cartKey)) || [];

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

        localStorage.setItem(cartKey, JSON.stringify(cartItems));
        window.location.href = redirectUrl;
    }

    // Initial load of products
    async function initializeHomepage() {
        // Only run this code if we are on a page with a product container
        if (allProductSections) {
            const baseProducts = await fetchProducts();
            const newProducts = JSON.parse(localStorage.getItem('newProducts')) || [];
            // Combine products from JSON file and localStorage
            allProducts = [...baseProducts, ...newProducts];

            // Calculate sales statistics to display on product cards
            const allOrders = fetchAllOrders();
            const productSales = calculateProductSales(allOrders);
            const maxQuantitySold = Object.keys(productSales).length > 0 
                ? Math.max(...Object.values(productSales)) 
                : 0;

            // Set up price filter if it exists on the page
            if (priceFilter && priceValue) {
                const maxProductPrice = allProducts.length > 0 ? Math.max(...allProducts.map(p => p.price)) : 5000;
                const roundedMax = Math.ceil(maxProductPrice / 50) * 50;
                priceFilter.max = roundedMax;
                priceFilter.value = roundedMax;
                priceValue.textContent = `$${roundedMax}`;

                priceFilter.addEventListener('input', () => {
                    const currentMaxPrice = parseInt(priceFilter.value, 10);
                    priceValue.textContent = `$${currentMaxPrice}`;
                    renderCategorizedProducts(allProducts, currentMaxPrice, productSales, maxQuantitySold);
                });

                renderCategorizedProducts(allProducts, roundedMax, productSales, maxQuantitySold);
                renderSalesPerformanceCharts(allProducts, productSales);
            } else {
                renderCategorizedProducts(allProducts, null, productSales, maxQuantitySold);
                renderSalesPerformanceCharts(allProducts, productSales);
            }
        }
    }
    
    initializeHomepage();
});