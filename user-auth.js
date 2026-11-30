document.addEventListener('DOMContentLoaded', () => {
    // This script checks for user authentication and updates the navigation bar.
    const isUserAuthenticated = sessionStorage.getItem('isUserAuthenticated') === 'true';
    const navUl = document.querySelector('nav ul');

    if (navUl) {
        const loginLi = navUl.querySelector('a[href="login.html"]')?.parentElement;

        if (isUserAuthenticated) {
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
            const userName = currentUser ? currentUser.name : 'User';

            // Log the page view for the authenticated user.
            // This relies on user-activity-tracker.js being loaded first.
            if (window.userActivityTracker) {
                window.userActivityTracker.logEvent('page_view');
            }

            if (loginLi) {
                // Change "Login" link to a "Logout" button
                loginLi.innerHTML = `<a href="#" id="logout-user-btn" data-lang-key="nav_logout">Logout</a>`;

                // Add a welcome message
                const welcomeLi = document.createElement('li');
                welcomeLi.innerHTML = `<span class="nav-welcome-message">${window.getTranslation?.('welcome_user') || 'Welcome,'} ${userName}</span>`;
                navUl.insertBefore(welcomeLi, loginLi);

                // Add event listener for the new logout button
                const logoutBtn = document.getElementById('logout-user-btn');
                if (logoutBtn) {
                    logoutBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        sessionStorage.removeItem('isUserAuthenticated');
                        sessionStorage.removeItem('currentUser');
                        alert('You have been logged out.');
                        window.location.href = 'index.html';
                    });
                }
            }
        }
        // No 'else' needed, the link will just remain as "Login" by default.
    }
});