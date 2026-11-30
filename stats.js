document.addEventListener('DOMContentLoaded', () => {
    const salesChartCanvas = document.getElementById('sales-over-time-chart');
    const religionChartCanvas = document.getElementById('religion-distribution-chart');
    const loginsByGenderCanvas = document.getElementById('logins-by-gender-chart');
    const ageChartCanvas = document.getElementById('age-distribution-chart');
    const topProductsTbody = document.getElementById('top-products-tbody');
    const totalRevenueValue = document.getElementById('total-revenue-value');
    const totalOrdersValue = document.getElementById('total-orders-value');
    const totalProductsSoldValue = document.getElementById('total-products-sold-value');
    const avgOrderValue = document.getElementById('avg-order-value');
    const exportCsvBtn = document.getElementById('export-csv-btn');

    let allProducts = [];
    let allOrders = [];
    let userActivityLog = [];
    let productSalesData = [];
    let currentSort = { column: 'quantity', direction: 'desc' };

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
     * Fetches the user activity log from localStorage.
     * @returns {Array} An array of activity log events.
     */
    function fetchUserActivityLog() {
        return JSON.parse(localStorage.getItem('userActivityLog')) || [];
    }

    /**
     * Processes order data to aggregate sales by date.
     * @returns {object} An object with dates as keys and sales data as values.
     */
    function processSalesData() {
        const salesByDate = {}; // e.g., { '2023-10-27': { quantity: 5, revenue: 1250.50 } }

        allOrders.forEach(order => {
            const orderDate = new Date(order.orderDate).toISOString().split('T')[0]; // Get YYYY-MM-DD

            if (!salesByDate[orderDate]) {
                salesByDate[orderDate] = { quantity: 0, revenue: 0 };
            }

            order.items.forEach(item => {
                salesByDate[orderDate].quantity += item.quantity;
                salesByDate[orderDate].revenue += item.quantity * item.price;
            });
        });

        return salesByDate;
    }

    /**
     * Calculates and renders the summary cards data.
     */
    function renderSummaryCards() {
        if (!allOrders.length) return;

        let totalRevenue = 0;
        let totalProductsSold = 0;
        const totalOrders = allOrders.length;

        allOrders.forEach(order => {
            // Use the order summary total if it exists, as it includes shipping.
            if (order.summary && typeof order.summary.total === 'number') {
                totalRevenue += order.summary.total;
            } else { // Fallback for older order structures without a summary object
                let orderSubtotal = 0;
                order.items.forEach(item => {
                    orderSubtotal += item.price * item.quantity;
                });
                // Assuming a fixed shipping for older orders if not specified
                totalRevenue += orderSubtotal + (order.summary ? order.summary.shipping : 10);
            }

            order.items.forEach(item => {
                totalProductsSold += item.quantity;
            });
        });

        const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

        if (totalRevenueValue) totalRevenueValue.textContent = `$${totalRevenue.toFixed(2)}`;
        if (totalOrdersValue) totalOrdersValue.textContent = totalOrders;
        if (totalProductsSoldValue) totalProductsSoldValue.textContent = totalProductsSold;
        if (avgOrderValue) avgOrderValue.textContent = `$${averageOrderValue.toFixed(2)}`;
    }

    /**
     * Renders the sales over time chart.
     */
    function renderSalesChart() {
        const salesData = processSalesData();
        const sortedDates = Object.keys(salesData).sort((a, b) => new Date(a) - new Date(b));

        const labels = sortedDates;
        const quantityData = sortedDates.map(date => salesData[date].quantity);
        const revenueData = sortedDates.map(date => salesData[date].revenue);

        if (salesChartCanvas) {
            new Chart(salesChartCanvas, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: window.getTranslation('chart_label_quantity_sold'),
                            data: quantityData,
                            borderColor: 'var(--primary-color)',
                            backgroundColor: 'rgba(42, 157, 143, 0.6)',
                            yAxisID: 'y',
                        },
                        {
                            label: window.getTranslation('chart_label_revenue'),
                            data: revenueData,
                            borderColor: 'var(--secondary-color)',
                            backgroundColor: 'rgba(233, 196, 106, 0.6)',
                            yAxisID: 'y1',
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: {
                            type: 'time',
                            time: {
                                unit: 'day',
                                tooltipFormat: 'MMM dd, yyyy'
                            },
                            title: {
                                display: true,
                                text: window.getTranslation('chart_text_date')
                            }
                        },
                        y: {
                            type: 'linear',
                            display: true,
                            position: 'left',
                            title: {
                                display: true,
                                text: window.getTranslation('chart_text_quantity_sold')
                            },
                            beginAtZero: true
                        },
                        y1: {
                            type: 'linear',
                            display: true,
                            position: 'right',
                            title: {
                                display: true,
                                text: window.getTranslation('chart_text_revenue')
                            },
                            grid: {
                                drawOnChartArea: false, // only want the grid lines for one axis to show up
                            },
                            beginAtZero: true
                        }
                    },
                    plugins: {
                        tooltip: {
                            mode: 'index',
                            intersect: false,
                        }
                    }
                }
            });
        }
    }

    /**
     * Renders the total visitor count from localStorage.
     */
    function renderVisitorCount() {
        const visitorCount = parseInt(localStorage.getItem('visitorCount') || '0', 10);
        if (totalVisitorsValue) {
            totalVisitorsValue.textContent = visitorCount;
        }
    }

    /**
     * Renders charts related to user login demographics.
     */
    function renderLoginDemographicsCharts() {
        const loginEvents = userActivityLog.filter(event => event.eventType === 'user_login');

        if (loginEvents.length === 0) {
            if (religionChartCanvas) religionChartCanvas.parentElement.innerHTML = '<p style="text-align:center; padding: 2rem;">No user login data available to display demographics.</p>';
            if (loginsByGenderCanvas) loginsByGenderCanvas.parentElement.innerHTML = '';
            if (ageChartCanvas) ageChartCanvas.parentElement.innerHTML = '';
            return;
        }

        // 1. Religion Distribution Chart (Doughnut)
        if (religionChartCanvas) {
            const religionCounts = loginEvents.reduce((acc, event) => {
                const religion = (event.details.religion || 'unknown').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                acc[religion] = (acc[religion] || 0) + 1;
                return acc;
            }, {});

            new Chart(religionChartCanvas, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(religionCounts),
                    datasets: [{
                        label: 'Religion Distribution',
                        data: Object.values(religionCounts),
                        backgroundColor: [
                            'rgba(42, 157, 143, 0.8)',
                            'rgba(233, 196, 106, 0.8)',
                            'rgba(231, 111, 81, 0.8)',
                            'rgba(38, 70, 83, 0.8)',
                            'rgba(244, 162, 97, 0.8)',
                            'rgba(108, 117, 125, 0.8)'
                        ],
                        borderColor: 'var(--card-bg-color)',
                        borderWidth: 3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'right' }
                    }
                }
            });
        }

        // 2. Logins by Gender Over Time (Stacked Bar)
        if (loginsByGenderCanvas) {
            const loginsByDateAndGender = loginEvents.reduce((acc, event) => {
                const date = new Date(event.timestamp).toISOString().split('T')[0];
                const gender = event.details.gender; // 'male' or 'female'

                if (!acc[date]) {
                    acc[date] = { male: 0, female: 0 };
                }
                if (gender === 'male' || gender === 'female') {
                    acc[date][gender]++;
                }
                return acc;
            }, {});

            const sortedDates = Object.keys(loginsByDateAndGender).sort((a, b) => new Date(a) - new Date(b));

            new Chart(loginsByGenderCanvas, {
                type: 'bar',
                data: {
                    labels: sortedDates,
                    datasets: [{
                        label: 'Male',
                        data: sortedDates.map(date => loginsByDateAndGender[date].male),
                        backgroundColor: 'rgba(54, 162, 235, 0.7)',
                    }, {
                        label: 'Female',
                        data: sortedDates.map(date => loginsByDateAndGender[date].female),
                        backgroundColor: 'rgba(255, 99, 132, 0.7)',
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: {
                            stacked: true,
                            type: 'time',
                            time: { unit: 'day', tooltipFormat: 'MMM dd, yyyy' },
                            grid: { display: false }
                        },
                        y: {
                            stacked: true,
                            beginAtZero: true,
                            title: { display: true, text: 'Number of Logins' }
                        }
                    },
                    plugins: {
                        tooltip: {
                            mode: 'index',
                            intersect: false
                        }
                    }
                }
            });
        }

        // 3. Age Distribution Chart (Bar)
        if (ageChartCanvas) {
            const ageGroups = {
                '13-17': 0,
                '18-24': 0,
                '25-34': 0,
                '35-44': 0,
                '45-54': 0,
                '55+': 0,
                'Unknown': 0
            };

            loginEvents.forEach(event => {
                const age = parseInt(event.details.age, 10);
                if (!isNaN(age)) {
                    if (age >= 13 && age <= 17) ageGroups['13-17']++;
                    else if (age >= 18 && age <= 24) ageGroups['18-24']++;
                    else if (age >= 25 && age <= 34) ageGroups['25-34']++;
                    else if (age >= 35 && age <= 44) ageGroups['35-44']++;
                    else if (age >= 45 && age <= 54) ageGroups['45-54']++;
                    else if (age >= 55) ageGroups['55+']++;
                    else ageGroups['Unknown']++;
                } else {
                    ageGroups['Unknown']++;
                }
            });

            new Chart(ageChartCanvas, {
                type: 'bar',
                data: {
                    labels: Object.keys(ageGroups),
                    datasets: [{
                        label: 'Number of Logins',
                        data: Object.values(ageGroups),
                        backgroundColor: 'rgba(244, 162, 97, 0.7)',
                        borderColor: 'rgba(231, 111, 81, 1)',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: 'Number of Logins'
                            }
                        },
                        x: {
                            title: {
                                display: true,
                                text: 'Age Groups'
                            }
                        }
                    }
                }
            });
        }
    }


    /**
     * Processes sales data to aggregate by product, calculates detailed stats,
     * and renders a sortable table.
     */
    function renderProductPerformanceStats() {
        const productSales = {}; // { productId: { quantity: X, revenue: Y } }
        let grandTotalRevenue = 0;
        let grandTotalQuantity = 0;

        allOrders.forEach(order => {
            order.items.forEach(item => {
                if (!productSales[item.id]) {
                    // Find product info once and store it
                    const productInfo = allProducts.find(p => p.id === item.id);
                    productSales[item.id] = {
                        quantity: 0,
                        revenue: 0,
                        name: productInfo ? productInfo.name : `Product ID: ${item.id}`
                    };
                }
                const itemQuantity = item.quantity;
                const itemRevenue = item.quantity * item.price;

                productSales[item.id].quantity += itemQuantity;
                productSales[item.id].revenue += itemRevenue;
                grandTotalQuantity += itemQuantity;
                grandTotalRevenue += itemRevenue;
            });
        });

        // Convert to an array and add calculated fields
        productSalesData = Object.keys(productSales).map(id => {
            const sale = productSales[id];
            const avgPrice = sale.quantity > 0 ? sale.revenue / sale.quantity : 0;
            const percentQty = grandTotalQuantity > 0 ? (sale.quantity / grandTotalQuantity) * 100 : 0;
            const percentRev = grandTotalRevenue > 0 ? (sale.revenue / grandTotalRevenue) * 100 : 0;

            return {
                id: parseInt(id, 10),
                ...sale,
                avgPrice,
                percentQty,
                percentRev
            };
        });

        // Initial render
        sortAndRenderTable();

        // Add sorting event listeners
        const tableHeaders = document.querySelectorAll('.stats-table.sortable th');
        tableHeaders.forEach(header => {
            header.addEventListener('click', () => {
                const sortColumn = header.dataset.sort;
                if (currentSort.column === sortColumn) {
                    currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
                } else {
                    currentSort.column = sortColumn;
                    // Default to descending for numeric columns, ascending for text
                    currentSort.direction = (sortColumn === 'name') ? 'asc' : 'desc';
                }
                sortAndRenderTable();
            });
        });
    }

    /**
     * Sorts the global product sales data and triggers a re-render of the table.
     */
    function sortAndRenderTable() {
        productSalesData.sort((a, b) => {
            const valA = a[currentSort.column];
            const valB = b[currentSort.column];

            let comparison = 0;
            if (typeof valA === 'string') {
                comparison = valA.localeCompare(valB);
            } else {
                comparison = valA - valB;
            }

            return currentSort.direction === 'asc' ? comparison : -comparison;
        });

        renderDetailedProductTable(productSalesData);
        updateSortIndicators();
    }

    /**
     * Renders the detailed product sales table into the DOM.
     * @param {Array} data - The sorted array of product sales data.
     */
    function renderDetailedProductTable(data) {
        if (!topProductsTbody) return;

        topProductsTbody.innerHTML = '';
        data.forEach(soldProduct => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${soldProduct.id}</td>
                <td>${soldProduct.name}</td>
                <td>${soldProduct.quantity}</td>
                <td>$${soldProduct.revenue.toFixed(2)}</td>
                <td>$${soldProduct.avgPrice.toFixed(2)}</td>
                <td>${soldProduct.percentQty.toFixed(2)}%</td>
                <td>${soldProduct.percentRev.toFixed(2)}%</td>
            `;
            topProductsTbody.appendChild(row);
        });
    }

    /**
     * Updates the visual indicators (arrows) on the table headers to show the current sort column and direction.
     */
    function updateSortIndicators() {
        const tableHeaders = document.querySelectorAll('.stats-table.sortable th');
        tableHeaders.forEach(header => {
            header.classList.remove('sort-asc', 'sort-desc');
            if (header.dataset.sort === currentSort.column) {
                header.classList.add(`sort-${currentSort.direction}`);
            }
        });
    }

    /**
     * Converts the product sales data to a CSV string and triggers a download.
     */
    function exportTableToCSV() {
        if (productSalesData.length === 0) {
            alert("No data to export.");
            return;
        }

        // Use the translated headers for the CSV file, matching the table
        const headers = [
            window.getTranslation('table_id'),
            window.getTranslation('table_name'),
            window.getTranslation('table_qty_sold'),
            window.getTranslation('table_total_revenue'),
            window.getTranslation('table_avg_price'),
            window.getTranslation('table_percent_qty'),
            window.getTranslation('table_percent_rev')
        ];

        // Function to escape commas and quotes in a cell
        const formatCell = (cell) => {
            const cellStr = String(cell).replace(/"/g, '""'); // Escape double quotes
            if (cellStr.includes(',') || cellStr.includes('\n')) {
                return `"${cellStr}"`; // Enclose in double quotes if it contains a comma or newline
            }
            return cellStr;
        };

        const csvRows = [
            headers.join(','), // Header row
            ...productSalesData.map(row => [
                row.id,
                formatCell(row.name),
                row.quantity,
                row.revenue.toFixed(2),
                row.avgPrice.toFixed(2),
                `${row.percentQty.toFixed(2)}%`,
                `${row.percentRev.toFixed(2)}%`
            ].join(','))
        ];

        const csvString = csvRows.join('\n');
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' }); // Add BOM for Excel compatibility

        const link = document.createElement("a");
        if (link.download !== undefined) { // Feature detection
            const url = URL.createObjectURL(blob);
            const date = new Date().toISOString().split('T')[0];
            link.setAttribute("href", url);
            link.setAttribute("download", `sales-report-${date}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }
    }

    /**
     * Main initialization function.
     */
    async function init() {
        // Wait for translations to be ready before rendering anything that uses them
        document.addEventListener('translationsReady', async () => {
            allProducts = await fetchAllProducts();
            allOrders = fetchAllOrders();
            userActivityLog = fetchUserActivityLog();

            renderSummaryCards();
            renderSalesChart();
            renderProductPerformanceStats();
            renderLoginDemographicsCharts();
            renderVisitorCount(); // Call the new function here
            // Add event listener for the export button
            if (exportCsvBtn) {
                exportCsvBtn.addEventListener('click', exportTableToCSV);
            }
        });
    }

    init();
});