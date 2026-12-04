/**
 * Login Page — connects to Flask auth API
 * Role-based redirect after login
 */

// Toggle password visibility
function togglePassword() {
    const passwordField = document.getElementById('password');
    if (passwordField.type === 'password') {
        passwordField.type = 'text';
    } else {
        passwordField.type = 'password';
    }
}

// Fill demo credentials helper
function fillDemoCredentials(email, password) {
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    if (emailInput) emailInput.value = email;
    if (passwordInput) passwordInput.value = password;
    showAlert(`Filled demo credentials for ${email}. Click Sign In to continue.`, 'success');
}

// Handle login form submission
async function handleLogin(event) {
    event.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe').checked;

    const btnText = document.getElementById('loginBtnText');
    const spinner = document.getElementById('loginSpinner');
    const submitBtn = event.target.querySelector('button[type="submit"]');

    btnText.style.display = 'none';
    spinner.style.display = 'inline';
    submitBtn.disabled = true;

    try {
        const res = await window.API.auth.login(email, password);
        const userData = {
            ...res.user,
            loggedIn: true,
            loginTime: new Date().toISOString()
        };

        if (rememberMe) {
            localStorage.setItem('smartcode_user', JSON.stringify(userData));
        } else {
            sessionStorage.setItem('smartcode_user', JSON.stringify(userData));
        }

        showAlert('Login successful! Redirecting...', 'success');

        setTimeout(() => {
            const redirect = sessionStorage.getItem('redirect_after_login');
            sessionStorage.removeItem('redirect_after_login');

            if (redirect) {
                window.location.href = redirect;
            } else {
                // Role-based redirect
                const role = (userData.role || 'student').toLowerCase();
                if (role === 'admin') {
                    window.location.href = './admin-panel.html';
                } else {
                    window.location.href = './courses.html';
                }
            }
        }, 1500);

    } catch (err) {
        // If server offline, fall back to local validation
        if (err.message.includes("fetch") || err.message.includes("Failed")) {
            _localLogin(email, password, rememberMe);
        } else {
            showAlert(err.message || 'Invalid email or password.', 'danger');
            btnText.style.display = 'inline';
            spinner.style.display = 'none';
            submitBtn.disabled = false;
        }
    }
}

function _localLogin(email, password, rememberMe) {
    const btnText = document.getElementById('loginBtnText');
    const spinner = document.getElementById('loginSpinner');
    const submitBtn = document.querySelector('button[type="submit"]');

    setTimeout(() => {
        showAlert('Cannot connect to server. Please ensure the backend is running.', 'danger');
        btnText.style.display = 'inline';
        spinner.style.display = 'none';
        if (submitBtn) submitBtn.disabled = false;
    }, 500);
}

function showAlert(message, type) {
    const alertDiv = document.getElementById('alertMessage');
    alertDiv.textContent = message;
    alertDiv.style.display = 'block';

    if (type === 'danger') {
        alertDiv.style.background = '#FEF2F2';
        alertDiv.style.color = '#DC2626';
        alertDiv.style.border = '1px solid #FECACA';
    } else {
        alertDiv.style.background = '#ECFDF5';
        alertDiv.style.color = '#047857';
        alertDiv.style.border = '1px solid #A7F3D0';
    }

    setTimeout(() => alertDiv.style.display = 'none', 3500);
}

// Auto-focus and check if already logged in
window.addEventListener('load', () => {
    const user = localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user');
    if (user) {
        const userData = JSON.parse(user);
        if (userData?.loggedIn) {
            const role = (userData.role || 'student').toLowerCase();
            if (role === 'admin') {
                window.location.href = './admin-panel.html';
            } else {
                window.location.href = './courses.html';
            }
        }
    }
    document.getElementById('email')?.focus();
});
