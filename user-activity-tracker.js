// user-activity-tracker.js

/**
 * A client-side tracker for logging authenticated user interactions.
 * NOTE: This stores data in localStorage and is for demonstration.
 * For a production environment, these events should be sent to a secure backend service.
 */
(function(window) {
    /**
     * Retrieves the current user's identifier.
     * @returns {string|null} The user's name or null if not found.
     */
    function getCurrentUserId() {
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
        // Using name as a unique identifier for this example. In a real app, this would be a user ID.
        return currentUser ? `${currentUser.name} ${currentUser.surname}` : null;
    }

    /**
     * Logs a specific event for the authenticated user.
     * @param {string} eventType - The type of event (e.g., 'page_view', 'order_confirmed').
     * @param {object} details - An object containing event-specific data.
     */
    function logUserEvent(eventType, details = {}) {
        const userId = getCurrentUserId();
        if (!userId) {
            console.error("User activity tracker: Could not identify user.");
            return;
        }

        const event = {
            userId: userId,
            eventType: eventType,
            timestamp: new Date().toISOString(),
            url: window.location.pathname,
            details: details
        };

        try {
            const activityLog = JSON.parse(localStorage.getItem('userActivityLog')) || [];
            activityLog.push(event);
            localStorage.setItem('userActivityLog', JSON.stringify(activityLog));
        } catch (error) {
            console.error("Failed to log user event:", error);
        }
    }

    // Expose the logUserEvent function to the global window object
    // so other scripts can call it.
    window.userActivityTracker = {
        logEvent: logUserEvent
    };

})(window);