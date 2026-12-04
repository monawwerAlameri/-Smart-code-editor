/**
 * Settings Page — full backend API integration
 * Loads profile data to pre-fill form, saves profile changes via API.
 */

document.addEventListener('DOMContentLoaded', async function () {

    // ── Sidebar toggle ────────────────────────────────────────────────────────
    const sidebar       = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            sidebar.classList.toggle('active');
            sidebarToggle.textContent = sidebar.classList.contains('active') ? '✕' : '☰';
        });
    }
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 992 && sidebar?.classList.contains('active')
            && !sidebar.contains(e.target) && !sidebarToggle?.contains(e.target)) {
            sidebar.classList.remove('active');
            if (sidebarToggle) sidebarToggle.textContent = '☰';
        }
    });
    window.addEventListener('resize', () => {
        if (window.innerWidth > 992 && sidebar) {
            sidebar.classList.remove('active');
            if (sidebarToggle) sidebarToggle.textContent = '☰';
        }
    });

    // ── Notification bell ─────────────────────────────────────────────────────
    document.getElementById('notificationBell')?.addEventListener('click', () => {
        window.location.href = './notifications.html';
    });

    // ── Search keyboard shortcut ──────────────────────────────────────────────
    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('globalSearch')?.focus();
        }
    });

    // ── Get logged-in user ────────────────────────────────────────────────────
    const userData = JSON.parse(
        localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null'
    );
    const username = userData?.username || null;

    if (userData) {
        const firstName = (userData.full_name || userData.name || userData.username || 'User').split(' ')[0];
        const nameEl  = document.getElementById('sidebarUserName');
        const unameEl = document.getElementById('sidebarUserUsername');
        const hdrEl   = document.getElementById('headerUserName');
        if (nameEl)  nameEl.textContent  = (userData.full_name || userData.name || 'User');
        if (unameEl) unameEl.textContent = '@' + (userData.username || 'user');
        if (hdrEl)   hdrEl.textContent   = firstName;
    }

    // ── Pre-fill settings from API ────────────────────────────────────────────
    if (username) {
        try {
            const res     = await window.API.profile.get(username);
            const profile = res.profile;
            if (profile) {
                const fullNameEl = document.getElementById('settingsFullName');
                const emailEl    = document.getElementById('settingsEmail');
                const usernameEl = document.getElementById('settingsUsername');
                if (fullNameEl) fullNameEl.value = profile.name     || '';
                if (emailEl)    emailEl.value    = profile.email    || '';
                if (usernameEl) usernameEl.value = '@' + (profile.username || username);
            }
        } catch (e) {
            console.warn('Could not load profile for settings pre-fill:', e);
        }
    }

    // ── Save Profile button ───────────────────────────────────────────────────
    document.getElementById('saveProfileBtn')?.addEventListener('click', async () => {
        if (!username) {
            _showAlert('You must be logged in to update settings.', 'danger');
            return;
        }
        const name = document.getElementById('settingsFullName')?.value.trim() || '';
        const btn  = document.getElementById('saveProfileBtn');
        if (btn) btn.disabled = true;

        try {
            await window.API.profile.update({ username, name });
            if (userData) {
                userData.full_name = name; userData.name = name;
                if (localStorage.getItem('smartcode_user')) {
                    localStorage.setItem('smartcode_user', JSON.stringify(userData));
                } else {
                    sessionStorage.setItem('smartcode_user', JSON.stringify(userData));
                }
            }
            _showAlert('Profile settings saved successfully!', 'success');
        } catch (err) {
            _showAlert(err.message || 'Failed to save settings.', 'danger');
        } finally {
            if (btn) btn.disabled = false;
        }
    });
});

// ── Account deletion ──────────────────────────────────────────────────────────
async function confirmDelete() {
    if (!confirm('WARNING: This action cannot be undone!\n\nAre you absolutely sure you want to delete your account? All your data will be permanently lost.')) return;
    if (!confirm('Please confirm one more time. This is your last chance to cancel.')) return;

    var userData = JSON.parse(
        localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null'
    );
    var username = userData && userData.username;
    if (!username) {
        _showAlert('Could not identify your account. Please log in again.', 'danger');
        return;
    }

    _showAlert('Deleting your account...', 'danger');
    try {
        await window.API.deleteAccount(username);
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        _showAlert('Account deleted. Redirecting...', 'danger');
        setTimeout(function() { window.location.href = './login.html'; }, 2000);
    } catch (err) {
        _showAlert(err.message || 'Failed to delete account. Please try again.', 'danger');
    }
}

// ── Alert ─────────────────────────────────────────────────────────────────────
function _showAlert(message, type) {
    let alertDiv = document.getElementById('settingsAlert');
    if (!alertDiv) {
        alertDiv = document.createElement('div');
        alertDiv.id = 'settingsAlert';
        alertDiv.style.cssText = 'position:fixed;top:80px;right:20px;z-index:9999;padding:1rem 1.5rem;border-radius:12px;font-weight:600;color:#fff;max-width:320px';
        document.body.appendChild(alertDiv);
    }
    alertDiv.textContent = message;
    alertDiv.style.background = type === 'danger' ? 'rgba(239,68,68,0.9)' : 'rgba(16,185,129,0.9)';
    alertDiv.style.display = 'block';
    setTimeout(() => { alertDiv.style.display = 'none'; }, 3000);
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    }
}
