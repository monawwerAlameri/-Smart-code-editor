/**
 * Edit Profile Page — full backend API integration
 * Pre-fills form from API, saves changes back to backend.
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

    // ── Pre-fill form from API ────────────────────────────────────────────────
    if (username) {
        try {
            const res     = await window.API.profile.get(username);
            const profile = res.profile;
            if (profile) {
                const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
                set('fullName', profile.name);
                set('username', profile.username);
                set('email',    profile.email);
                set('bio',      profile.bio);
                set('phone',    profile.phone);
                set('location', profile.location);
                set('website',  profile.website);
                set('github',   profile.github);
                set('linkedin', profile.linkedin);
                set('company',  profile.company);

                // Update avatar with real initials
                var displayName = profile.name || profile.username || username;
                var avatarPreview = document.getElementById('avatarPreview');
                if (avatarPreview) {
                    var role = (profile.role || 'student').toLowerCase();
                    var themeData = window.ROLE_THEMES_DATA;
                    var avatarColor = (themeData && themeData[role]) ? themeData[role].avatarBg : '#1D4ED8';
                    var initials = displayName.split(' ').map(function(w) { return w[0]; }).join('').toUpperCase().slice(0, 2) || 'U';
                    avatarPreview.src = 'data:image/svg+xml,' + encodeURIComponent(
                        '<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140">' +
                        '<circle cx="70" cy="70" r="70" fill="' + avatarColor + '"/>' +
                        '<text x="70" y="85" text-anchor="middle" font-size="56" fill="white" font-family="Inter" font-weight="600">' + initials + '</text></svg>'
                    );
                }
            }
        } catch (e) {
            console.warn('Could not load profile for pre-fill:', e);
        }
    }

    // ── Form submit → save to API ─────────────────────────────────────────────
    document.getElementById('editProfileForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();

        const g = (id) => (document.getElementById(id)?.value || '').trim();

        const name     = g('fullName');
        const email    = g('email');
        const bio      = g('bio');
        const phone    = g('phone');
        const location = g('location');
        const website  = g('website');
        const github   = g('github');
        const linkedin = g('linkedin');
        const company  = g('company');

        if (!username) {
            _showAlert('You must be logged in to update your profile.', 'danger');
            return;
        }

        const submitBtn = e.target.querySelector('button[type="submit"]');
        if (submitBtn) { submitBtn.disabled = true; submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'; }

        try {
            await window.API.profile.update({ username, name, email, bio, phone, location, website, github, linkedin, company });

            if (userData) {
                userData.full_name = name; userData.name = name;
                userData.email = email;
                if (localStorage.getItem('smartcode_user')) {
                    localStorage.setItem('smartcode_user', JSON.stringify(userData));
                } else {
                    sessionStorage.setItem('smartcode_user', JSON.stringify(userData));
                }
                // Update sidebar & header immediately
                var sn = document.getElementById('sidebarUserName');
                var hn = document.getElementById('headerUserName');
                if (sn) sn.textContent = name;
                if (hn) hn.textContent = name.split(' ')[0];
            }

            _showAlert('Profile updated successfully!', 'success');
            setTimeout(() => window.location.href = './profile.html', 1500);
        } catch (err) {
            _showAlert(err.message || 'Failed to update profile. Try again.', 'danger');
            if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes'; }
        }
    });
});

// ── Avatar helpers ────────────────────────────────────────────────────────────
function previewAvatar(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const preview = document.getElementById('avatarPreview');
            if (preview) preview.src = e.target.result;
        };
        reader.readAsDataURL(input.files[0]);
    }
}

function resetAvatar() {
    const preview = document.getElementById('avatarPreview');
    if (preview) {
        preview.src = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22140%22 height=%22140%22 viewBox=%220 0 140 140%22%3E%3Ccircle cx=%2270%22 cy=%2270%22 r=%2270%22 fill=%22%231D4ED8%22/%3E%3Ctext x=%2270%22 y=%2285%22 text-anchor=%22middle%22 font-size=%2256%22 fill=%22white%22 font-family=%22Inter%22 font-weight=%22600%22%3EKX%3C/text%3E%3C/svg%3E';
    }
}

// ── Alert ─────────────────────────────────────────────────────────────────────
function _showAlert(message, type) {
    let alertDiv = document.getElementById('editProfileAlert');
    if (!alertDiv) {
        alertDiv = document.createElement('div');
        alertDiv.id = 'editProfileAlert';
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
