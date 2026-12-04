/**
 * Authentication Protection Script
 * Include this in all protected pages to require login
 */

(function () {
    'use strict';

    // Check if user is authenticated
    function checkAuth() {
        const user = localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user');

        if (!user) {
            // Not logged in - redirect to login
            const currentPage = window.location.pathname;
            sessionStorage.setItem('redirect_after_login', currentPage);
            window.location.href = './login.html';
            return false;
        }

        return true;
    }

    // Run check when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', checkAuth);
    } else {
        checkAuth();
    }
})();
