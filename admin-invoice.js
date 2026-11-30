document.addEventListener('DOMContentLoaded', () => {
    const invoiceItemsContainer = document.getElementById('invoice-items-container');
    const invoiceSubtotalSpan = document.getElementById('invoice-subtotal-price');
    const productSelect = document.getElementById('product-select');
    const btnAddInvoiceItem = document.getElementById('btn-add-invoice-item');
    const btnClearCart = document.getElementById('clear-cart-btn');
    const invoiceShippingSpan = document.getElementById('invoice-shipping-cost');
    const invoiceTotalSpan = document.getElementById('invoice-total-price');
    const printBtn = document.getElementById('print-invoice-btn');
    const buyerNameInput = document.getElementById('buyer-name');
    const buyerPhoneInput = document.getElementById('buyer-phone');
    const startingLocationInput = document.getElementById('starting-location');
    const buyerStateInput = document.getElementById('buyer-state');
    const buyerAddressInput = document.getElementById('buyer-address');
    const buyerDistanceInput = document.getElementById('buyer-distance');
    const baseShippingFeeInput = document.getElementById('base-shipping-fee');
    const perKmRateInput = document.getElementById('per-km-rate');
    const deliveryOptions = document.querySelectorAll('input[name="delivery-option"]');
    const startingLocationGroup = document.getElementById('starting-location-group');
    const addressFormGroup = document.getElementById('address-form-group');
    const deliveryStateGroup = document.getElementById('delivery-state-group');
    const distanceFormGroup = document.getElementById('distance-form-group');
    const baseShippingFeeGroup = document.getElementById('base-shipping-fee-group');
    const perKmRateGroup = document.getElementById('per-km-rate-group');

    let buyerPhoneIti;
    let allProducts = []; // To store all products after fetching

    // Define shipping costs.
    const SHIPPING_COST_OFFICE = 0.00;


    /**
     * Fetches all products from the JSON file.
     * @returns {Promise<Array>} A promise that resolves to an array of all products.
     */
    async function fetchAllProducts() {
        try {
            const response = await fetch('products.json');
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error("Could not fetch products:", error);
            return [];
        }
    }

    /**
     * Saves buyer details to localStorage for the admin.
     */
    function saveBuyerDetails() {
        const selectedDelivery = document.querySelector('input[name="delivery-option"]:checked').value;
        const details = {
            name: buyerNameInput.value,
            phone: buyerPhoneIti.getNumber(),
            startingLocation: startingLocationInput.value,
            state: buyerStateInput.value,
            address: buyerAddressInput.value,
            distance: buyerDistanceInput.value,
            delivery: selectedDelivery,
            perKmRate: perKmRateInput.value,
            baseShippingFee: baseShippingFeeInput.value
        };
        localStorage.setItem('adminBuyerDetails', JSON.stringify(details));
    }

    /**
     * Loads buyer details from localStorage and populates the form.
     */
    function loadBuyerDetails() {
        const details = JSON.parse(localStorage.getItem('adminBuyerDetails')) || {};
        if (details.name) buyerNameInput.value = details.name;
        if (details.phone) {
            buyerPhoneIti.setNumber(details.phone);
        }
        if (details.startingLocation) startingLocationInput.value = details.startingLocation;
        if (details.state) buyerStateInput.value = details.state;
        if (details.address) buyerAddressInput.value = details.address;
        if (details.distance) buyerDistanceInput.value = details.distance;
        if (details.perKmRate !== undefined) perKmRateInput.value = details.perKmRate;
        if (details.baseShippingFee !== undefined) baseShippingFeeInput.value = details.baseShippingFee;
        if (details.delivery) {
            document.querySelector(`input[name="delivery-option"][value="${details.delivery}"]`).checked = true;
        }
        toggleAddressField(); // Set initial state of address field
    }

    /**
     * Shows or hides the address field based on the selected delivery option.
     */
    function toggleAddressField() {
        const selectedDelivery = document.querySelector('input[name="delivery-option"]:checked').value;
        if (selectedDelivery === 'office') {
            startingLocationGroup.style.display = 'none';
            deliveryStateGroup.style.display = 'none';
            addressFormGroup.style.display = 'none';
            distanceFormGroup.style.display = 'none';
            baseShippingFeeGroup.style.display = 'none';
            perKmRateGroup.style.display = 'none';
            startingLocationInput.required = false;
            buyerStateInput.required = false;
            buyerAddressInput.required = false;
            buyerDistanceInput.required = false;
            baseShippingFeeInput.required = false;
            perKmRateInput.required = false;
        } else {
            startingLocationGroup.style.display = 'block';
            deliveryStateGroup.style.display = 'block';
            addressFormGroup.style.display = 'block';
            distanceFormGroup.style.display = 'block';
            baseShippingFeeGroup.style.display = 'block';
            perKmRateGroup.style.display = 'block';
            startingLocationInput.required = true;
            buyerStateInput.required = true;
            buyerAddressInput.required = true;
            buyerDistanceInput.required = true;
            baseShippingFeeInput.required = true;
            perKmRateInput.required = true;
        }
    }

    /**
     * Populates the product selector dropdown with all available products.
     */
    function populateProductSelector() {
        if (!productSelect) return;
        // Clear existing options except the placeholder
        productSelect.innerHTML = '<option value="">-- Add a product to the order --</option>';
        allProducts.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} - $${product.price.toFixed(2)}`;
            productSelect.appendChild(option);
        });
    }

    /**
     * Retrieves admin cart items from localStorage.
     * @returns {Array} An array of cart items.
     */
    function getCartItems() {
        return JSON.parse(localStorage.getItem('adminCartItems')) || [];
    }

    /**
     * Saves admin cart items to localStorage.
     * @param {Array} cartItems - The array of cart items to save.
     */
    function saveCartItems(cartItems) {
        localStorage.setItem('adminCartItems', JSON.stringify(cartItems));
    }

    /**
     * Renders the shopping cart/invoice table.
     * @param {Array} cartItems - The items currently in the cart.
     * @param {Array} allProducts - All available products.
     */
    function renderCart(cartItems, allProducts) {
        invoiceItemsContainer.innerHTML = '';
        let subtotal = 0;

        cartItems.forEach(item => {
            const product = allProducts.find(p => p.id === item.id);
            if (product) {
                const itemSubtotal = product.price * item.quantity;
                const itemRow = document.createElement('tr');
                // Add a data attribute for the product ID to the row
                itemRow.dataset.productId = item.id;
                itemRow.innerHTML = `
                    <td>${product.name}</td>
                    <td>${product.category || 'N/A'}</td>
                    <td>$${product.price.toFixed(2)}</td>
                    <td>
                        <input type="number" class="quantity-input" value="${item.quantity}" min="1" data-product-id="${item.id}">
                    </td>
                    <td class="subtotal">$${itemSubtotal.toFixed(2)}</td>
                    <td>
                        <button class="btn-remove-item" data-product-id="${item.id}">Remove</button>
                    </td>
                `;
                invoiceItemsContainer.appendChild(itemRow);
                subtotal += itemSubtotal;
            }
        });

        return subtotal;
    }

    /**
     * Calculates shipping and grand total, then updates the invoice summary in the DOM.
     * @param {number} subtotal - The subtotal of all items in the cart.
     */
    function updateInvoiceSummary(subtotal) {
        const selectedDelivery = document.querySelector('input[name="delivery-option"]:checked').value;
        let shippingCost = 0;

        if (selectedDelivery === 'home') {
            const distance = parseFloat(buyerDistanceInput.value) || 0;
            const baseShippingFee = parseFloat(baseShippingFeeInput.value) || 0;
            const perKmRate = parseFloat(perKmRateInput.value) || 0;
            shippingCost = baseShippingFee + (distance * perKmRate);
        } else {
            shippingCost = SHIPPING_COST_OFFICE;
        }
        const grandTotal = subtotal + shippingCost;

        invoiceSubtotalSpan.textContent = `$${subtotal.toFixed(2)}`;
        invoiceShippingSpan.textContent = `$${shippingCost.toFixed(2)}`;
        invoiceTotalSpan.textContent = `$${grandTotal.toFixed(2)}`;
    }

    /**
     * Adds a selected product to the cart or increments its quantity if it already exists.
     * @param {string} productId - The ID of the product to add.
     */
    function addProductToCart(productId) {
        if (!productId) {
            alert('Please select a product to add.');
            return;
        }
        const numericProductId = parseInt(productId, 10);
        let cartItems = getCartItems();
        const existingItem = cartItems.find(item => item.id === numericProductId);

        if (existingItem) {
            existingItem.quantity++;
        } else {
            cartItems.push({ id: numericProductId, quantity: 1 });
        }

        saveCartItems(cartItems);
        rerenderCart();
    }

    /**
     * Removes an entire product line from the cart and updates the display.
     * @param {number} productId - The ID of the product to remove.
     */
    function removeProductFromCart(productId) {
        let cartItems = getCartItems();
        cartItems = cartItems.filter(item => item.id !== productId);
        saveCartItems(cartItems);
        rerenderCart();
    }

    /**
     * Updates the quantity of a product in the cart.
     * @param {number} productId - The ID of the product to update.
     * @param {number} newQuantity - The new quantity.
     */
    function updateQuantity(productId, newQuantity) {
        let cartItems = getCartItems();
        const itemToUpdate = cartItems.find(item => item.id === productId);

        if (itemToUpdate) {
            itemToUpdate.quantity = newQuantity;
            saveCartItems(cartItems);
            rerenderCart();
        }
    }

    /**
     * Clears all items from the shopping cart.
     */
    function clearCart() {
        if (confirm('Are you sure you want to clear the entire order?')) {
            saveCartItems([]); // Save an empty array
            rerenderCart();
        }
    }

    /** Renders the cart and updates the summary. */
    function rerenderCart() {
        const cartItems = getCartItems();
        const subtotal = renderCart(cartItems, allProducts);
        updateInvoiceSummary(subtotal);
    }

    // Event listener for removing items
    invoiceItemsContainer.addEventListener('click', (event) => {
        if (event.target.classList.contains('btn-remove-item')) {
            const productId = parseInt(event.target.dataset.productId, 10);
            removeProductFromCart(productId);
        }
    });

    // Event listener for quantity changes
    invoiceItemsContainer.addEventListener('input', (event) => {
        if (event.target.classList.contains('quantity-input')) {
            const productId = parseInt(event.target.dataset.productId, 10);
            const newQuantity = parseInt(event.target.value, 10);

            if (newQuantity > 0) {
                updateQuantity(productId, newQuantity);
            }
        }
    });

    // Event listeners for buyer details form
    buyerNameInput.addEventListener('input', saveBuyerDetails); 
    buyerPhoneInput.addEventListener('input', saveBuyerDetails); // For number typing
    buyerPhoneInput.addEventListener('countrychange', saveBuyerDetails); // For country dropdown change
    startingLocationInput.addEventListener('input', saveBuyerDetails);
    buyerStateInput.addEventListener('input', saveBuyerDetails);
    buyerAddressInput.addEventListener('input', saveBuyerDetails);
    buyerDistanceInput.addEventListener('input', () => {
        saveBuyerDetails();
        rerenderCart();
    });
    baseShippingFeeInput.addEventListener('input', () => {
        saveBuyerDetails();
        rerenderCart();
    });
    perKmRateInput.addEventListener('input', () => {
        saveBuyerDetails();
        rerenderCart();
    });
    deliveryOptions.forEach(option => {
        option.addEventListener('change', () => {
            toggleAddressField();
            saveBuyerDetails();
            rerenderCart();
        });
    });

    // Event listeners for new invoice actions
    if (btnAddInvoiceItem) {
        btnAddInvoiceItem.addEventListener('click', () => {
            addProductToCart(productSelect.value);
        });
    }

    if (btnClearCart) {
        btnClearCart.addEventListener('click', clearCart);
    }

    /**
     * Main function to initialize the invoice page.
     */
    async function init() {
        // Initialize intl-tel-input first
        if (buyerPhoneInput) {
            buyerPhoneIti = window.intlTelInput(buyerPhoneInput, {
                utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.19/js/utils.js",
                initialCountry: "auto",
                geoIpLookup: function(callback) {
                    fetch("https://ipapi.co/json")
                      .then(res => res.json())
                      .then(data => callback(data.country_code))
                      .catch(() => callback("us"));
                },
                separateDialCode: true,
            });
        }

        // Load buyer details from localStorage first
        loadBuyerDetails();
        // Fetch all products and store them
        const baseProducts = await fetchAllProducts();
        const newProducts = JSON.parse(localStorage.getItem('newProducts')) || [];
        allProducts = [...baseProducts, ...newProducts];
        
        populateProductSelector();
        rerenderCart();
    }

    // Event listener for the print button
    if (printBtn) {
        printBtn.addEventListener('click', () => window.print());
    }

    init();
});