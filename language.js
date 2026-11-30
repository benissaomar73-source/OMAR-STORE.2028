document.addEventListener('DOMContentLoaded', async () => {
    const languageSelectors = document.querySelectorAll('.language-select');
    let translations = {};

    /**
     * Load translations from the JSON file.
     */
    async function loadTranslations() {
        try {
            const response = await fetch('translations.json');
            if (response.ok) {
                translations = await response.json();
            } else {
                console.error('Failed to load translations.');
            }
        } catch (error) {
            console.error('Error fetching translations:', error);
        }
    }

    /**
     * Apply translations to all elements with a data-lang-key attribute.
     * @param {string} lang - The language code (e.g., 'en', 'fr').
     */
    function applyTranslations(lang) {
        document.querySelectorAll('[data-lang-key]').forEach(element => {
            const key = element.getAttribute('data-lang-key');
            const translation = translations[lang]?.[key];
            if (translation) {
                if (element.hasAttribute('placeholder')) {
                    element.setAttribute('placeholder', translation);
                } else {
                    element.textContent = translation;
                }
            }
        });
    }

    /**
     * Set the language, save the preference, and reload the page to apply changes everywhere.
     * @param {string} lang - The language code to set.
     */
    function setLanguage(lang) {
        const currentLang = localStorage.getItem('language');
        if (currentLang !== lang) {
            localStorage.setItem('language', lang);
            location.reload();
        }
    }

    /**
     * Initialize the language system on page load.
     */
    async function init() {
        await loadTranslations();
        const savedLanguage = localStorage.getItem('language') || navigator.language.split('-')[0] || 'en';
        const supportedLanguages = ['en', 'fr', 'ar'];
        const currentLang = supportedLanguages.includes(savedLanguage) ? savedLanguage : 'en';

        // Set language direction and update the select dropdown value
        if (currentLang === 'ar') {
            document.documentElement.setAttribute('dir', 'rtl');
        } else {
            document.documentElement.setAttribute('dir', 'ltr');
        }
        languageSelectors.forEach(selector => selector.value = currentLang);

        // Apply translations to static content
        applyTranslations(currentLang);

        // Expose a global function for other scripts to use (e.g., for charts)
        window.getTranslation = function(key) {
            const lang = localStorage.getItem('language') || 'en';
            return translations[lang]?.[key] || key;
        };

        // Signal that translations are ready for any scripts that need to wait
        document.dispatchEvent(new CustomEvent('translationsReady'));
    }

    // Add event listener to all language selectors
    languageSelectors.forEach(selector => {
        selector.addEventListener('change', (event) => {
            setLanguage(event.target.value);
        });
    });

    await init();
});