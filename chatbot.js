document.addEventListener('DOMContentLoaded', () => {
    const chatbotWidget = document.getElementById('shopper-chatbot');
    if (!chatbotWidget) return;

    const toggleButton = document.getElementById('chatbot-toggle');
    const closeButton = document.getElementById('chatbot-close');
    const windowEl = document.getElementById('chatbot-window');
    const form = document.getElementById('chatbot-form');
    const input = document.getElementById('chatbot-input');
    const messagesEl = document.getElementById('chatbot-messages');
    const quickActions = document.querySelectorAll('.quick-action');

    function formatPrice(value) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0
        }).format(value);
    }

    function addMessage(text, sender = 'bot') {
        const wrapper = document.createElement('div');
        wrapper.className = `message ${sender}`;

        const bubble = document.createElement('p');
        bubble.innerHTML = text;
        wrapper.appendChild(bubble);
        messagesEl.appendChild(wrapper);
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function getBudgetFromQuery(query) {
        const budgetMatch = query.match(/(?:under|below|less than|budget|cheap|affordable)\s*\$?(\d+)/i);
        if (budgetMatch) return Number(budgetMatch[1]);

        const maxPriceMatch = query.match(/\$?(\d+)/);
        if (/under|below|less than|budget/.test(query) && maxPriceMatch) {
            return Number(maxPriceMatch[1]);
        }

        return null;
    }

    function categoryMatchesQuery(category, query) {
        if (!category) return true;

        if (/(laptop|computer|pc|gaming)/i.test(query) && (category === 'electronics' || category === 'appliances')) {
            return true;
        }

        if (/(phone|mobile|smartphone)/i.test(query) && category === 'mobiles') {
            return true;
        }

        if (/(appliance|kitchen|home|washing|fridge|microwave|toaster|rice cooker|grinder)/i.test(query) && category === 'appliances') {
            return true;
        }

        return false;
    }

    function getRecommendations(query) {
        const lowerQuery = query.toLowerCase();
        const budget = getBudgetFromQuery(lowerQuery);
        const preferredCategory = lowerQuery.includes('phone') || lowerQuery.includes('mobile')
            ? 'mobiles'
            : lowerQuery.includes('laptop') || lowerQuery.includes('computer') || lowerQuery.includes('gaming')
                ? 'electronics'
                : lowerQuery.includes('appliance') || lowerQuery.includes('kitchen') || lowerQuery.includes('home')
                    ? 'appliances'
                    : null;

        return fetch('products.json')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Unable to load products');
                }
                return response.json();
            })
            .then(products => {
                let filtered = products.filter(product => {
                    if (preferredCategory && product.category !== preferredCategory) {
                        return false;
                    }

                    if (budget && product.price > budget) {
                        return false;
                    }

                    if (lowerQuery.includes('gaming') && product.category === 'electronics' && /(laptop|gaming|pc|pc gaming|victus)/i.test(product.name)) {
                        return true;
                    }

                    return categoryMatchesQuery(product.category, lowerQuery) || /laptop|phone|mobile|gaming|appliance/.test(lowerQuery);
                });

                if (filtered.length === 0) {
                    filtered = products.filter(product => {
                        if (preferredCategory && product.category !== preferredCategory) {
                            return false;
                        }
                        if (budget && product.price > budget) {
                            return false;
                        }
                        return true;
                    });
                }

                return filtered
                    .sort((a, b) => {
                        const gamingBoostA = /gaming|laptop|gaming laptop/i.test(a.name) ? 1 : 0;
                        const gamingBoostB = /gaming|laptop|gaming laptop/i.test(b.name) ? 1 : 0;
                        return (b.rating + gamingBoostB) - (a.rating + gamingBoostA);
                    })
                    .slice(0, 3);
            });
    }

    function handleBotReply(query) {
        const sanitizedQuery = query.trim();
        if (!sanitizedQuery) return;

        addMessage(sanitizedQuery, 'user');

        getRecommendations(sanitizedQuery)
            .then(products => {
                if (!products || products.length === 0) {
                    addMessage('I could not find a matching product right now, but I can help you narrow it down. Try: “best gaming laptop”, “phone under $300”, or “home appliance”.');
                    return;
                }

                const firstProduct = products[0];
                const productList = products.map(product => {
                    const stars = product.rating ? `⭐ ${product.rating.toFixed(1)}/5` : '';
                    return `<li><a href="product.html?id=${product.id}" target="_blank">${product.name}</a> — ${formatPrice(product.price)} ${stars}</li>`;
                }).join('');

                let response = `For “${sanitizedQuery}”, I’d recommend these options:<br><ul class="recommendation-list">${productList}</ul>`;

                if (/gaming/i.test(sanitizedQuery) && firstProduct.category === 'electronics') {
                    response += '<br>For gaming, look for strong graphics, enough RAM, and a fast SSD.';
                }

                if (/phone|mobile|smartphone/i.test(sanitizedQuery)) {
                    response += '<br>For everyday use, I usually prioritize battery life and camera quality.';
                }

                addMessage(response);
            })
            .catch(() => {
                addMessage('I am having trouble loading product suggestions right now. Please try again in a moment.');
            });
    }

    function toggleChatWindow() {
        windowEl.classList.toggle('hidden');
        if (!windowEl.classList.contains('hidden')) {
            input.focus();
        }
    }

    toggleButton.addEventListener('click', toggleChatWindow);
    closeButton.addEventListener('click', () => windowEl.classList.add('hidden'));

    quickActions.forEach(button => {
        button.addEventListener('click', () => {
            const query = button.dataset.query;
            handleBotReply(query);
            if (!windowEl.classList.contains('hidden')) {
                input.focus();
            }
        });
    });

    form.addEventListener('submit', event => {
        event.preventDefault();
        const value = input.value.trim();
        if (!value) return;
        handleBotReply(value);
        input.value = '';
    });

    input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            form.requestSubmit();
        }
    });

    windowEl.classList.add('hidden');
});
