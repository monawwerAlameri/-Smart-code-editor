/**
 * Register Page — connects to Flask auth API
 * Students only — instructors are added by admin
 */

function togglePassword(fieldId) {
    fieldId = fieldId || 'password';
    var field = document.getElementById(fieldId);
    if (field) field.type = field.type === 'password' ? 'text' : 'password';
}

function checkPasswordStrength() {
    var pw = document.getElementById('password');
    if (!pw) return;
    var val = pw.value;
    var strength = 0;
    if (val.length >= 8) strength++;
    if (/[A-Z]/.test(val)) strength++;
    if (/[0-9]/.test(val)) strength++;
    if (/[^a-zA-Z0-9]/.test(val)) strength++;

    var colors = ['#ef4444', '#f59e0b', '#0ea5e9', '#10b981'];
    var labels = ['Weak', 'Fair', 'Good', 'Strong'];

    for (var i = 1; i <= 4; i++) {
        var bar = document.getElementById('strength' + i);
        if (bar) {
            bar.style.background = i <= strength ? colors[Math.min(strength - 1, 3)] : '#E2E8F0';
        }
    }
    var text = document.getElementById('strengthText');
    if (text && val.length > 0) {
        text.textContent = labels[Math.min(strength - 1, 3)] || 'Weak';
        text.style.color = colors[Math.min(strength - 1, 3)] || '#ef4444';
    } else if (text) {
        text.textContent = '';
    }
}

async function handleRegister(event) {
    event.preventDefault();

    var name = (document.getElementById('fullName') || document.getElementById('name'));
    name = name ? name.value.trim() : '';
    var username = document.getElementById('username')?.value.trim() || '';
    var email = document.getElementById('email')?.value.trim() || '';
    var password = document.getElementById('password')?.value || '';
    var role = 'student';

    var btnText = document.getElementById('registerBtnText');
    var spinner = document.getElementById('registerSpinner');
    var submitBtn = event.target.querySelector('button[type="submit"]');

    // Client-side validation
    if (!name || name.length < 3) {
        showAlert('Full name must be at least 3 characters.', 'danger');
        return;
    }
    if (!username || username.length < 4) {
        showAlert('Username must be at least 4 characters.', 'danger');
        return;
    }
    if (password.length < 8) {
        showAlert('Password must be at least 8 characters.', 'danger');
        return;
    }

    if (btnText) btnText.style.display = 'none';
    if (spinner) spinner.style.display = 'inline';
    if (submitBtn) submitBtn.disabled = true;

    try {
        var res = await window.API.auth.registerWithRole(name, username, email, password, role);
        var userData = { ...res.user, loggedIn: true, loginTime: new Date().toISOString() };
        sessionStorage.setItem('smartcode_user', JSON.stringify(userData));

        showAlert('Account created! Redirecting...', 'success');
        setTimeout(function() { window.location.href = './courses.html'; }, 1500);

    } catch (err) {
        if (err.message.includes("fetch") || err.message.includes("Failed")) {
            _localRegister(name, username, email, password, role);
        } else {
            showAlert(err.message || 'Registration failed. Please try again.', 'danger');
            if (btnText) btnText.style.display = 'inline';
            if (spinner) spinner.style.display = 'none';
            if (submitBtn) submitBtn.disabled = false;
        }
    }
}

function _localRegister(name, username, email, password, role) {
    var btnText = document.getElementById('registerBtnText');
    var spinner = document.getElementById('registerSpinner');
    var submitBtn = document.querySelector('button[type="submit"]');

    setTimeout(function() {
        showAlert('Cannot connect to server. Please ensure the backend is running.', 'danger');
        if (btnText) btnText.style.display = 'inline';
        if (spinner) spinner.style.display = 'none';
        if (submitBtn) submitBtn.disabled = false;
    }, 500);
}

function showAlert(message, type) {
    var alertDiv = document.getElementById('alertMessage');
    if (!alertDiv) return;
    alertDiv.textContent = message;
    alertDiv.style.display = 'block';
    alertDiv.style.background = type === 'danger' ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)';
    alertDiv.style.color = '#fff';
    setTimeout(function() { alertDiv.style.display = 'none'; }, 3000);
}
