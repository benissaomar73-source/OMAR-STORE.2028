// This script provides a basic, client-side-only authentication check.
// WARNING: This is not secure for a production environment.
// A determined user can easily bypass this by viewing the source code,
// as the password is sent to the client.
// For real security, you need a proper backend authentication system.

(function() {
    // Use sessionStorage to keep the user authenticated for the current browser tab session.
    // It will be cleared when the tab is closed.
    const isAuthenticated = sessionStorage.getItem('isAdminAuthenticated');

    if (isAuthenticated === 'true') {
        // User is already authenticated for this session, so we allow access.
        return;
    }

    // The password is hardcoded here. In a real application, this is highly insecure.
    const correctPassword = 'admin'; // Simple password for demonstration.

    // Prompt the user for the password.
    const enteredPassword = prompt('Please enter the admin password to access this page:');

    if (enteredPassword === correctPassword) {
        // If the password is correct, set a flag in sessionStorage.
        alert('Password correct. Welcome, Admin!');
        sessionStorage.setItem('isAdminAuthenticated', 'true');
    } else {
        // If the password is wrong or the prompt is cancelled, redirect to the homepage.
        alert('Incorrect password. You do not have permission to view this page. Redirecting to homepage.');
        // Use replace() so the user can't use the "back" button to get back to the admin page prompt.
        window.location.replace('index.html');
    }
})();