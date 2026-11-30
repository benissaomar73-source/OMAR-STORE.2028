// This script handles the simple, client-side visitor counting logic.

(function() {
    // This counter is for unique browsers, not authenticated users.
    // We will not run this logic if a user is logged in, as they will be tracked separately.
    const isUserAuthenticated = sessionStorage.getItem('isUserAuthenticated') === 'true';
    if (isUserAuthenticated) {
        return;
    }

    // We use a flag to ensure we only count a visitor once per browser/device.
    // This is a simple approach and a determined user could clear their storage
    // to be counted again. For true unique visitor tracking, a server-side
    // solution is required.
    const hasVisited = localStorage.getItem('hasVisitedSite');

    if (!hasVisited) {
        // Mark this browser as having visited.
        localStorage.setItem('hasVisitedSite', 'true');

        // Get the current count, increment it, and save it back.
        let visitorCount = parseInt(localStorage.getItem('visitorCount') || '0', 10);
        localStorage.setItem('visitorCount', (visitorCount + 1).toString());
    }
})();