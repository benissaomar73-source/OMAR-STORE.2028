document.addEventListener('DOMContentLoaded', () => {
    const ordersTbody = document.getElementById('orders-tbody');
    const printListBtn = document.getElementById('print-list-btn');

    function renderOrders() {
        if (!ordersTbody) return;

        const orders = JSON.parse(localStorage.getItem('orders')) || [];
        ordersTbody.innerHTML = '';

        if (orders.length === 0) {
            ordersTbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No orders found.</td></tr>';
            return;
        }

        // Sort orders from newest to oldest
        orders.sort((a, b) => b.orderId - a.orderId);

        orders.forEach(order => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${order.orderId}</td>
                <td>${new Date(order.orderDate).toLocaleString()}</td>
                <td>${order.customerDetails.name || 'N/A'}</td>
                <td>$${order.summary.total.toFixed(2)}</td>
                <td><span class="status-badge status-${order.status.toLowerCase()}">${order.status}</span></td>
                <td>
                    <button class="btn-view-details" data-order-id="${order.orderId}">View Details</button>
                    ${String(order.status || '').toLowerCase() === 'cancelled'
                        ? '<button class="btn-delete" disabled>Cancelled</button>'
                        : `<button class="btn-delete" data-order-id="${order.orderId}">Cancel Order</button>`}
                </td>
            `;
            ordersTbody.appendChild(row);
        });
    }

    function viewOrderDetails(orderId) {
        // Redirect to a dedicated, printable order detail page
        window.location.href = `order-detail.html?orderId=${orderId}`;
    }

    function deleteOrder(orderId) {
        if (!confirm(`Cancel order with ID ${orderId}? Its tracked items will be returned to inventory.`)) {
            return;
        }

        const orders = JSON.parse(localStorage.getItem('orders')) || [];
        const order = orders.find(item => item.orderId === orderId);
        if (order && String(order.status || '').toLowerCase() !== 'cancelled') {
            window.Inventory.restoreOrder(order);
            order.status = 'Cancelled';
            localStorage.setItem('orders', JSON.stringify(orders));
            alert('Order cancelled. Any tracked stock has been returned to inventory.');
            renderOrders();
        } else {
            alert('Order not found.');
        }
    }

    if (ordersTbody) {
        ordersTbody.addEventListener('click', (event) => {
            if (event.target.classList.contains('btn-view-details')) {
                const orderId = parseInt(event.target.dataset.orderId, 10);
                viewOrderDetails(orderId);
            } else if (event.target.classList.contains('btn-delete')) {
                const orderId = parseInt(event.target.dataset.orderId, 10);
                deleteOrder(orderId);
            }
        });
    }

    if (printListBtn) {
        printListBtn.addEventListener('click', () => window.print());
    }

    renderOrders();
});