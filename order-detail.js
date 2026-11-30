document.addEventListener('DOMContentLoaded', () => {
    const orderInvoiceContainer = document.getElementById('order-invoice-container');
    const printBtn = document.getElementById('print-order-btn');

    /**
     * Renders the full details of an order into a printable invoice format.
     * @param {object} order - The order object to render.
     */
    function renderOrderDetails(order) {
        let itemsHTML = '';
        order.items.forEach(item => {
            itemsHTML += `
                <tr>
                    <td>${item.name} (ID: ${item.id})</td>
                    <td>${item.quantity}</td>
                    <td>$${item.price.toFixed(2)}</td>
                    <td>$${(item.quantity * item.price).toFixed(2)}</td>
                </tr>
            `;
        });

        const invoiceHTML = `
            <div class="invoice-header">
                <div class="invoice-logo">
                    <h2>Reda Online Store</h2>
                </div>
                <div class="invoice-title">
                    <h1>INVOICE</h1>
                    <p>Order ID: <strong>#${order.orderId}</strong></p>
                    <p>Date: ${new Date(order.orderDate).toLocaleDateString()}</p>
                </div>
            </div>

            <div class="invoice-customer-details">
                <h3>Bill To:</h3>
                <p><strong>${order.customerDetails.name}</strong></p>
                <p>${order.customerDetails.phone}</p>
                ${order.customerDetails.delivery === 'home' ? `
                    <p>${order.customerDetails.address}</p>
                    <p>${order.customerDetails.state}</p>
                    ${order.customerDetails.coords ? `<p>GPS: ${order.customerDetails.coords}</p>` : ''}
                ` : '<p>Pickup from Delivery Office</p>'}
            </div>

            <table class="invoice-table">
                <thead>
                    <tr>
                        <th>Item Description</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHTML}
                </tbody>
            </table>

            <div class="invoice-summary">
                <div class="summary-row">
                    <span>Subtotal:</span>
                    <span>$${order.summary.subtotal.toFixed(2)}</span>
                </div>
                <div class="summary-row">
                    <span>Shipping:</span>
                    <span>$${order.summary.shipping.toFixed(2)}</span>
                </div>
                <div class="summary-row total-row">
                    <strong>Total:</strong>
                    <strong>$${order.summary.total.toFixed(2)}</strong>
                </div>
            </div>

            <div class="invoice-footer">
                <p>Thank you for your business!</p>
            </div>
        `;
        orderInvoiceContainer.innerHTML = invoiceHTML;
    }

    async function init() {
        const urlParams = new URLSearchParams(window.location.search);
        const orderId = parseInt(urlParams.get('orderId'), 10);

        if (!orderId) {
            orderInvoiceContainer.innerHTML = '<p class="error-message">No Order ID provided. Please go back to the orders list.</p>';
            return;
        }

        const orders = JSON.parse(localStorage.getItem('orders')) || [];
        const order = orders.find(o => o.orderId === orderId);

        if (order) {
            document.title = `Order #${order.orderId}`;
            renderOrderDetails(order);
        } else {
            orderInvoiceContainer.innerHTML = `<p class="error-message">Order with ID #${orderId} not found.</p>`;
        }
    }

    if (printBtn) {
        printBtn.addEventListener('click', () => {
            window.print();
        });
    }

    init();
});