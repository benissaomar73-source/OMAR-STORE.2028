(() => {
    const STORAGE_KEY = 'inventoryData';
    const CANCELLED_STATUSES = new Set(['cancelled', 'canceled', 'refunded']);

    function readData() {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { stock: {}, movements: [] };
    }

    function saveData(data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    function getStock(productId) {
        const stock = readData().stock;
        return Object.prototype.hasOwnProperty.call(stock, productId)
            ? stock[productId]
            : null;
    }

    function getSoldTotals() {
        const orders = JSON.parse(localStorage.getItem('orders')) || [];
        const totals = {};

        orders.forEach(order => {
            if (CANCELLED_STATUSES.has(String(order.status || '').toLowerCase())) return;
            (order.items || []).forEach(item => {
                totals[item.id] = (totals[item.id] || 0) + Number(item.quantity || 0);
            });
        });

        return totals;
    }

    function checkAvailability(items) {
        const requested = {};
        items.forEach(item => {
            requested[item.id] = (requested[item.id] || 0) + Number(item.quantity);
        });

        const shortages = [];
        Object.entries(requested).forEach(([productId, quantity]) => {
            const available = getStock(productId);
            if (available !== null && quantity > available) {
                shortages.push({ productId: Number(productId), requested: quantity, available });
            }
        });

        return shortages;
    }

    function receiveStock(productId, quantity) {
        if (!Number.isInteger(quantity) || quantity <= 0) {
            throw new Error('Enter a whole number greater than zero for received stock.');
        }

        const data = readData();
        const currentStock = Object.prototype.hasOwnProperty.call(data.stock, productId)
            ? data.stock[productId]
            : null;
        data.stock[productId] = (currentStock || 0) + quantity;
        data.movements.push({
            type: currentStock === null ? 'opening' : 'receipt',
            productId,
            quantity,
            date: new Date().toISOString()
        });
        saveData(data);
    }

    function setInitialStock(productId, quantity) {
        if (!Number.isInteger(quantity) || quantity < 0) {
            throw new Error('Initial stock must be a whole number of zero or more.');
        }

        const data = readData();
        if (Object.prototype.hasOwnProperty.call(data.stock, productId)) {
            throw new Error('Stock has already been initialized for this product.');
        }

        data.stock[productId] = quantity;
        data.movements.push({
            type: 'opening',
            productId,
            quantity,
            date: new Date().toISOString()
        });
        saveData(data);
    }

    function recordSale(items, orderId) {
        const data = readData();
        if (data.movements.some(movement => movement.type === 'sale' && movement.orderId === orderId)) {
            return [];
        }

        const shortages = checkAvailability(items);
        if (shortages.length > 0) return shortages;

        const requested = {};
        items.forEach(item => {
            requested[item.id] = (requested[item.id] || 0) + Number(item.quantity);
        });

        Object.entries(requested).forEach(([productId, quantity]) => {
            if (!Object.prototype.hasOwnProperty.call(data.stock, productId)) return;
            data.stock[productId] -= quantity;
            data.movements.push({
                type: 'sale',
                productId: Number(productId),
                quantity,
                orderId,
                date: new Date().toISOString()
            });
        });

        saveData(data);
        return [];
    }

    function restoreOrder(order) {
        const data = readData();
        if (data.movements.some(movement => movement.type === 'return' && movement.orderId === order.orderId)) {
            return;
        }

        const sales = data.movements.filter(
            movement => movement.type === 'sale' && movement.orderId === order.orderId
        );
        sales.forEach(sale => {
            data.stock[sale.productId] = (data.stock[sale.productId] || 0) + sale.quantity;
            data.movements.push({
                type: 'return',
                productId: sale.productId,
                quantity: sale.quantity,
                orderId: order.orderId,
                date: new Date().toISOString()
            });
        });

        saveData(data);
    }

    window.Inventory = {
        getStock,
        getSoldTotals,
        checkAvailability,
        receiveStock,
        setInitialStock,
        recordSale,
        restoreOrder
    };
})();
