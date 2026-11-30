// This script protects the checkout page, ensuring only authenticated users can access it.

(function() {
    const isUserAuthenticated = sessionStorage.getItem('isUserAuthenticated') === 'true';

    if (!isUserAuthenticated) {
        alert('You must be logged in to access the checkout page. Redirecting to login.');
        // Store the intended destination so we can redirect back after a successful login.
        sessionStorage.setItem('redirectAfterLogin', 'checkout.html');
        // Use replace() so the user can't use the "back" button to return to the protected page.
        window.location.replace('login.html');
    }
})();