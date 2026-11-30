document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const invoiceItemsContainer = document.getElementById('invoice-items-container');
    const buyerNameInput = document.getElementById('buyer-name');
    const buyerPhoneInput = document.getElementById('buyer-phone');
    const buyerStateInput = document.getElementById('buyer-state');
    const buyerAddressInput = document.getElementById('buyer-address');
    const deliveryOptions = document.querySelectorAll('input[name="delivery-option"]');
    const homeDeliveryFields = document.getElementById('home-delivery-fields');
    const getLocationBtn = document.getElementById('get-location-btn');
    const locationCoordsInput = document.getElementById('location-coords');
    const confirmOrderBtn = document.getElementById('confirm-order-btn');
    const clearCartBtn = document.getElementById('clear-cart-btn');

    // New elements for order confirmation display
    const orderConfirmationSection = document.getElementById('order-confirmation-section');
    const confOrderId = document.getElementById('conf-order-id');
    const confOrderDate = document.getElementById('conf-order-date');
    const confCustomerName = document.getElementById('conf-customer-name');
    const confOrderTotal = document.getElementById('conf-order-total');
    const confOrderItems = document.getElementById('conf-order-items');
    const goToHomeBtn = document.getElementById('go-to-home-btn');

    let buyerPhoneIti;
    let allProducts = [];

    // --- Core Functions ---

    async function fetchAllProducts() {
        // This function combines products from JSON and localStorage
        let products = [];
        try {
            const response = await fetch('products.json');
            if (response.ok) products = await response.json();
        } catch (error) {
            console.error("Could not fetch products.json:", error);
        }
        const newProducts = JSON.parse(localStorage.getItem('newProducts')) || [];
        return [...products, ...newProducts];
    }

    function getCartItems() {
        return JSON.parse(localStorage.getItem('cartItems')) || [];
    }

    function saveCartItems(cartItems) {
        localStorage.setItem('cartItems', JSON.stringify(cartItems));
    }

    // --- Buyer Details ---

    function saveBuyerDetails() {
        const selectedDelivery = document.querySelector('input[name="delivery-option"]:checked').value;
        const details = {
            name: buyerNameInput.value,
            phone: buyerPhoneIti.getNumber(),
            state: buyerStateInput.value,
            address: buyerAddressInput.value,
            delivery: selectedDelivery,
            coords: locationCoordsInput.value, // Save coordinates
        };
        localStorage.setItem('buyerDetails', JSON.stringify(details));
    }

    function loadBuyerDetails() {
        const details = JSON.parse(localStorage.getItem('buyerDetails')) || {};
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));

        // Pre-fill with logged-in user's data if available, otherwise use saved details from last visit
        if (currentUser) {
            buyerNameInput.value = `${currentUser.name} ${currentUser.surname}`;
            if (currentUser.phone) {
                buyerPhoneIti.setNumber(currentUser.phone);
            }
        } else {
            buyerNameInput.value = details.name || '';
            if (details.phone) {
                buyerPhoneIti.setNumber(details.phone);
            }
        }

        buyerStateInput.value = details.state || '';
        buyerAddressInput.value = details.address || '';
        locationCoordsInput.value = details.coords || '';
        if (details.delivery) {
            document.querySelector(`input[name="delivery-option"][value="${details.delivery}"]`).checked = true;
        }
        toggleDeliveryFields();
    }

    // --- UI Rendering ---

    function toggleDeliveryFields() {
        const selectedDelivery = document.querySelector('input[name="delivery-option"]:checked').value;
        homeDeliveryFields.style.display = selectedDelivery === 'home' ? 'block' : 'none';
    }

    function renderCart() {
        const cartItems = getCartItems();
        invoiceItemsContainer.innerHTML = '';
        if (cartItems.length === 0) {
            invoiceItemsContainer.innerHTML = '<tr><td colspan="5" style="text-align:center;">Your cart is empty.</td></tr>';
            updateInvoiceSummary(0);
            return;
        }

        let subtotal = 0;
        cartItems.forEach(item => {
            const product = allProducts.find(p => p.id === item.id);
            if (product) {
                const itemSubtotal = product.price * item.quantity;
                const itemRow = document.createElement('tr');
                itemRow.dataset.productId = item.id;
                itemRow.innerHTML = `
                    <td>${product.name}</td>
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
        updateInvoiceSummary(subtotal);
    }

    function updateInvoiceSummary(subtotal) {
        // Example: $10 flat shipping fee for customer orders
        const shippingCost = subtotal > 0 ? 10.00 : 0;
        const grandTotal = subtotal + shippingCost;

        const summaryContainer = document.querySelector('.invoice-summary');
        summaryContainer.innerHTML = `
            <div class="summary-row">
                <span>Subtotal:</span>
                <span id="invoice-subtotal-price">$${subtotal.toFixed(2)}</span>
            </div>
            <div class="summary-row">
                <span>Shipping:</span>
                <span id="invoice-shipping-cost">$${shippingCost.toFixed(2)}</span>
            </div>
            <div class="summary-row total-row">
                <strong>Total:</strong>
                <strong id="invoice-total-price">$${grandTotal.toFixed(2)}</strong>
            </div>
        `;
    }

    // --- Event Handlers ---

    function handleGetLocation() {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser.');
            return;
        }

        getLocationBtn.disabled = true;
        getLocationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Getting Location...';

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                locationCoordsInput.value = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
                saveBuyerDetails(); // Save the new coordinates
                alert('Location identified successfully!');
                getLocationBtn.disabled = false;
                getLocationBtn.innerHTML = '<i class="fas fa-map-marker-alt"></i> Get My Current Location';
            },
            (error) => {
                console.error('Geolocation error:', error);
                alert('Unable to retrieve your location. Please ensure you have granted location permissions for this site.');
                getLocationBtn.disabled = false;
                getLocationBtn.innerHTML = '<i class="fas fa-map-marker-alt"></i> Get My Current Location';
            }
        );
    }

    function updateQuantity(productId, newQuantity) {
        let cartItems = getCartItems();
        const itemToUpdate = cartItems.find(item => item.id === productId);
        if (itemToUpdate && newQuantity > 0) {
            itemToUpdate.quantity = newQuantity;
            saveCartItems(cartItems);
            renderCart();
        }
    }

    function removeProductFromCart(productId) {
        let cartItems = getCartItems();
        cartItems = cartItems.filter(item => item.id !== productId);
        saveCartItems(cartItems);
        renderCart();
    }
    
    function handleConfirmOrder() {
        const cartItems = getCartItems();
        if (cartItems.length === 0) {
            alert("Your cart is empty. Please add products before confirming your order.");
            return;
        }

        if (!buyerNameInput.value || !buyerPhoneInput.value.trim()) {
            alert("Please fill in your name and phone number.");
            return;
        }

        if (!buyerPhoneIti.isValidNumber()) {
            alert("Please enter a valid phone number.");
            return;
        }

        const shortages = window.Inventory.checkAvailability(cartItems);
        if (shortages.length > 0) {
            const messages = shortages.map(shortage => {
                const product = allProducts.find(item => item.id === shortage.productId);
                return `${product ? product.name : `Product ${shortage.productId}`}: ${shortage.available} available, ${shortage.requested} requested`;
            });
            alert(`Some items no longer have enough stock:\n${messages.join('\n')}\nPlease update your cart.`);
            return;
        }

        // 1. Calculate summary values
        let subtotal = 0;
        cartItems.forEach(item => {
            const product = allProducts.find(p => p.id === item.id);
            if (product) {
                subtotal += product.price * item.quantity;
            }
        });
        const shippingCost = subtotal > 0 ? 10.00 : 0;
        const total = subtotal + shippingCost;

        // 2. Create the order object
        const newOrder = {
            orderId: Date.now(),
            orderDate: new Date().toISOString(),
            customerDetails: JSON.parse(localStorage.getItem('buyerDetails')) || {},
            items: cartItems.map(item => {
                const product = allProducts.find(p => p.id === item.id);
                return {
                    id: item.id,
                    name: product ? product.name : 'Unknown Product',
                    price: product ? product.price : 0,
                    quantity: item.quantity
                };
            }),
            summary: {
                subtotal: subtotal,
                shipping: shippingCost,
                total: total
            },
            status: 'New' // Add a default status
        };

        const inventoryShortages = window.Inventory.recordSale(cartItems, newOrder.orderId);
        if (inventoryShortages.length > 0) {
            alert('Stock changed while you were checking out. Please review your cart and try again.');
            return;
        }

        // 3. Save the order to the 'orders' list in localStorage
        const orders = JSON.parse(localStorage.getItem('orders')) || [];
        orders.push(newOrder);
        localStorage.setItem('orders', JSON.stringify(orders));

        // Log this specific user interaction for analytics
        if (window.userActivityTracker) {
            window.userActivityTracker.logEvent('order_confirmed', {
                orderId: newOrder.orderId,
                itemCount: newOrder.items.length,
                total: newOrder.summary.total
            });
        }

        // alert("Thank you for your order! It has been placed successfully. We will contact you shortly."); // Removed default alert for better UX
        
        // 4. Clear the customer's cart and details
        saveCartItems([]);
        localStorage.removeItem('buyerDetails');
        
        // Instead of redirecting, display the confirmation section
        // Hide the checkout form elements
        document.querySelectorAll('.buyer-details').forEach(el => el.classList.add('hidden'));
        document.querySelector('.invoice-table').classList.add('hidden');
        document.querySelector('.invoice-summary').classList.add('hidden');
        document.querySelector('.invoice-actions').classList.add('hidden');

        // Show and populate the order confirmation section
        if (orderConfirmationSection) {
            confOrderId.textContent = newOrder.orderId;
            confOrderDate.textContent = new Date(newOrder.orderDate).toLocaleString();
            // Use customerDetails from the newOrder object
            confCustomerName.textContent = newOrder.customerDetails.name || 'N/A';
            confOrderTotal.textContent = `$${newOrder.summary.total.toFixed(2)}`;

            confOrderItems.innerHTML = '';
            newOrder.items.forEach(item => {
                const li = document.createElement('li');
                li.textContent = `${item.name} (x${item.quantity}) - $${(item.price * item.quantity).toFixed(2)}`;
                confOrderItems.appendChild(li);
            });

            orderConfirmationSection.classList.remove('hidden');
        }

        if (goToHomeBtn) {
            goToHomeBtn.addEventListener('click', () => {
                window.location.href = 'index.html';
            });
        }
    }

    // --- Initialization ---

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

        allProducts = await fetchAllProducts();
        loadBuyerDetails();
        renderCart();

        // Event Listeners
        [buyerNameInput, buyerStateInput, buyerAddressInput].forEach(input => {
            input.addEventListener('input', saveBuyerDetails);
        });
        buyerPhoneInput.addEventListener('input', saveBuyerDetails);
        buyerPhoneInput.addEventListener('countrychange', saveBuyerDetails);

        deliveryOptions.forEach(option => {
            option.addEventListener('change', () => {
                toggleDeliveryFields();
                saveBuyerDetails();
            });
        });

        if (getLocationBtn) getLocationBtn.addEventListener('click', handleGetLocation);
        if (confirmOrderBtn) confirmOrderBtn.addEventListener('click', handleConfirmOrder);

        if (clearCartBtn) {
            clearCartBtn.addEventListener('click', () => {
                if (confirm('Are you sure you want to clear your cart?')) {
                    saveCartItems([]);
                    renderCart();
                }
            });
        }

        invoiceItemsContainer.addEventListener('input', (event) => {
            if (event.target.classList.contains('quantity-input')) {
                const productId = parseInt(event.target.dataset.productId, 10);
                const newQuantity = parseInt(event.target.value, 10);
                updateQuantity(productId, newQuantity);
            }
        });

        invoiceItemsContainer.addEventListener('click', (event) => {
            if (event.target.classList.contains('btn-remove-item')) {
                const productId = parseInt(event.target.dataset.productId, 10);
                removeProductFromCart(productId);
            }
        });
    }

    init();
});