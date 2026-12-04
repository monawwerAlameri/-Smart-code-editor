/**
 * Admin Panel — User Management
 * All functions exposed globally so onclick handlers work reliably.
 */

var allUsers = [];
var currentFilter = 'all';

function _getUser() {
    var raw = localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user');
    if (!raw) return null;
    try { return JSON.parse(raw); } catch(e) { return null; }
}

function _timeAgo(dateStr) {
    if (!dateStr) return '';
    var d = new Date(dateStr);
    var now = new Date();
    var diff = Math.floor((now - d) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff/60) + 'm ago';
    if (diff < 86400) return Math.floor(diff/3600) + 'h ago';
    return Math.floor(diff/86400) + 'd ago';
}

function _roleIcon(role) {
    if (role === 'admin') return '<i class="fas fa-shield-alt"></i>';
    if (role === 'instructor') return '<i class="fas fa-chalkboard-teacher"></i>';
    return '<i class="fas fa-user-graduate"></i>';
}

function _roleBadgeClass(role) {
    if (role === 'admin') return 'role-badge-admin';
    if (role === 'instructor') return 'role-badge-instructor';
    return 'role-badge-student';
}

function _initials(name) {
    if (!name) return 'U';
    return name.split(' ').map(function(w){return w[0]||'';}).join('').toUpperCase().slice(0,2);
}

function _escapeHtml(str) {
    if (typeof str !== 'string') return String(str || '');
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function swalSuccess(title, text) {
    if (window.Swal) {
        Swal.fire({
            icon: 'success', title: title, text: text,
            showConfirmButton: true, confirmButtonText: 'OK',
            confirmButtonColor: '#10b981', cancelButtonColor: '#64748b',
            background: '#ffffff', color: '#0f172a', iconColor: '#10b981'
        });
    } else if (window.showToast) {
        window.showToast(text || title, 'success');
    } else {
        alert(title + ': ' + (text || ''));
    }
}

function swalError(title, text) {
    if (window.Swal) {
        Swal.fire({
            icon: 'error', title: title, text: text,
            showConfirmButton: true, confirmButtonText: 'OK',
            confirmButtonColor: '#ef4444', cancelButtonColor: '#64748b',
            background: '#ffffff', color: '#0f172a', iconColor: '#ef4444'
        });
    } else {
        alert(title + ': ' + (text || ''));
    }
}

function swalConfirm(title, text, confirmText) {
    if (window.Swal) {
        return Swal.fire({
            icon: 'warning', title: title, text: text,
            showCancelButton: true, confirmButtonText: confirmText || 'Yes, do it!',
            cancelButtonText: 'Cancel', confirmButtonColor: '#ef4444', cancelButtonColor: '#64748b',
            background: '#ffffff', color: '#0f172a', iconColor: '#f59e0b'
        });
    }
    return Promise.resolve({ isConfirmed: confirm(text || title) });
}

function loadStats() {
    fetch('/api/admin/stats')
        .then(function(r){ return r.json(); })
        .then(function(data) {
            animateNumber('statTotalUsers', data.total_users || 0);
            animateNumber('statStudents', data.total_students || 0);
            animateNumber('statInstructors', data.total_instructors || 0);
            animateNumber('statCourses', data.total_courses || 0);
            animateNumber('statChallenges', data.total_challenges || 0);
            animateNumber('statSubmissions', data.total_submissions || 0);
        })
        .catch(function(err){ console.error('loadStats error:', err); });
}

function animateNumber(id, target) {
    var el = document.getElementById(id);
    if (!el) return;
    var start = 0;
    var duration = 600;
    var startTime = null;
    function step(ts) {
        if (!startTime) startTime = ts;
        var progress = Math.min((ts - startTime) / duration, 1);
        el.textContent = Math.floor(progress * target).toLocaleString('en-US');
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = target.toLocaleString('en-US');
    }
    requestAnimationFrame(step);
}

function loadUsers() {
    fetch('/api/admin/users')
        .then(function(r){ return r.json(); })
        .then(function(data) {
            allUsers = data.users || [];
            renderUsers();
        })
        .catch(function(err){ console.error('loadUsers error:', err); });
}

function renderUsers() {
    var filtered = currentFilter === 'all' ? allUsers : allUsers.filter(function(u){return u.role === currentFilter;});
    var tbody = document.getElementById('usersTableBody');
    var cardsWrapper = document.getElementById('usersCardsWrapper');
    if (!tbody) return;

    tbody.innerHTML = '';
    var cardsHtml = '';

    filtered.forEach(function(u) {
        var ini = _initials(u.full_name);
        var joined = _timeAgo(u.created_at);
        tbody.innerHTML +=
            '<tr data-testid="row-user-' + u.id + '">' +
                '<td><div class="user-cell"><div class="user-cell-avatar">' + ini + '</div><div><strong>' + _escapeHtml(u.full_name || u.username) + '</strong><br><span class="text-muted">@' + _escapeHtml(u.username) + '</span></div></div></td>' +
                '<td>' + _escapeHtml(u.email) + '</td>' +
                '<td><span class="admin-role-badge ' + _roleBadgeClass(u.role) + '">' + _roleIcon(u.role) + ' ' + u.role + '</span></td>' +
                '<td><strong>' + (u.points||0).toLocaleString('en-US') + '</strong></td>' +
                '<td>' + (u.submissions_count||0) + '</td>' +
                '<td>' + joined + '</td>' +
                '<td class="actions-cell">' +
                    '<button type="button" class="action-btn edit" onclick="openEditUserModal(' + u.id + ')" title="Edit" data-testid="button-edit-' + u.id + '"><i class="fas fa-edit"></i></button>' +
                    '<button type="button" class="action-btn delete" onclick="confirmDeleteUser(' + u.id + ',\'' + _escapeHtml(u.username) + '\')" title="Delete" data-testid="button-delete-' + u.id + '"><i class="fas fa-trash"></i></button>' +
                '</td>' +
            '</tr>';

        cardsHtml +=
            '<div class="admin-user-card" data-testid="card-user-' + u.id + '">' +
                '<div class="admin-user-card-header">' +
                    '<div class="admin-user-card-avatar">' + ini + '</div>' +
                    '<div class="admin-user-card-info">' +
                        '<h4>' + _escapeHtml(u.full_name || u.username) + '</h4>' +
                        '<span class="text-muted">@' + _escapeHtml(u.username) + '</span>' +
                    '</div>' +
                    '<span class="admin-role-badge ' + _roleBadgeClass(u.role) + '">' + _roleIcon(u.role) + ' ' + u.role + '</span>' +
                '</div>' +
                '<div class="admin-user-card-stats">' +
                    '<div class="card-stat-item"><i class="fas fa-envelope"></i> ' + _escapeHtml(u.email) + '</div>' +
                    '<div class="card-stat-row">' +
                        '<div class="card-stat-item"><i class="fas fa-star"></i> ' + (u.points||0).toLocaleString('en-US') + ' pts</div>' +
                        '<div class="card-stat-item"><i class="fas fa-paper-plane"></i> ' + (u.submissions_count||0) + ' subs</div>' +
                        '<div class="card-stat-item"><i class="fas fa-book"></i> ' + (u.enrollments_count||0) + ' courses</div>' +
                    '</div>' +
                    '<div class="card-stat-item text-muted"><i class="fas fa-clock"></i> Joined ' + joined + '</div>' +
                '</div>' +
                '<div class="admin-user-card-actions">' +
                    '<button type="button" class="action-btn edit" onclick="openEditUserModal(' + u.id + ')"><i class="fas fa-edit"></i> Edit</button>' +
                    '<button type="button" class="action-btn delete" onclick="confirmDeleteUser(' + u.id + ',\'' + _escapeHtml(u.username) + '\')"><i class="fas fa-trash"></i> Delete</button>' +
                '</div>' +
            '</div>';
    });

    if (cardsWrapper) cardsWrapper.innerHTML = cardsHtml;
}

function loadActivity() {
    fetch('/api/admin/activity')
        .then(function(r){ return r.json(); })
        .then(function(data) {
            var subsList = document.getElementById('recentSubmissionsList');
            var usersList = document.getElementById('recentUsersList');

            if (subsList && data.recent_submissions) {
                subsList.innerHTML = data.recent_submissions.map(function(s) {
                    var statusClass = s.status === 'accepted' ? 'status-accepted' : 'status-error';
                    var statusIcon = s.status === 'accepted' ? '✅' : '❌';
                    return '<div class="activity-item" data-testid="activity-sub-' + s.id + '">' +
                        '<div class="activity-icon ' + statusClass + '">' + statusIcon + '</div>' +
                        '<div class="activity-info">' +
                            '<strong>' + _escapeHtml(s.full_name || s.username) + '</strong>' +
                            '<span class="admin-role-badge mini ' + _roleBadgeClass(s.role) + '">' + s.role + '</span>' +
                            '<p>' + _escapeHtml(s.challenge_name) + ' · ' + s.language + '</p>' +
                        '</div>' +
                        '<span class="activity-time">' + _timeAgo(s.submitted_at) + '</span>' +
                    '</div>';
                }).join('');
                if (data.recent_submissions.length === 0) {
                    subsList.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>No submissions yet</p></div>';
                }
            }

            if (usersList && data.recent_users) {
                usersList.innerHTML = data.recent_users.map(function(u) {
                    return '<div class="activity-item">' +
                        '<div class="activity-icon user-icon">' + _roleIcon(u.role) + '</div>' +
                        '<div class="activity-info">' +
                            '<strong>' + _escapeHtml(u.full_name || u.username) + '</strong>' +
                            '<span class="admin-role-badge mini ' + _roleBadgeClass(u.role) + '">' + u.role + '</span>' +
                            '<p>@' + _escapeHtml(u.username) + ' · ' + _escapeHtml(u.email) + '</p>' +
                        '</div>' +
                        '<span class="activity-time">' + _timeAgo(u.created_at) + '</span>' +
                    '</div>';
                }).join('');
            }
        })
        .catch(function(err){ console.error('loadActivity error:', err); });
}

// ══════════════════════════════════════════════════════════════
// MODAL: Add User
// ══════════════════════════════════════════════════════════════
function openAddUserModal() {
    console.log('>>> openAddUserModal called');
    var modal = document.getElementById('addUserModal');
    if (!modal) { console.error('addUserModal not found'); return; }
    modal.style.display = 'flex';
    modal.classList.add('active');
    document.getElementById('newUserName').value = '';
    document.getElementById('newUserUsername').value = '';
    document.getElementById('newUserEmail').value = '';
    document.getElementById('newUserPassword').value = '';
    document.getElementById('newUserRole').value = 'student';
    document.getElementById('addUserError').style.display = 'none';
    document.getElementById('newUserName').focus();
}

function closeAddUserModal() {
    var modal = document.getElementById('addUserModal');
    modal.style.display = 'none';
    modal.classList.remove('active');
}

function submitNewUser() {
    console.log('>>> submitNewUser called');
    var name = document.getElementById('newUserName').value.trim();
    var username = document.getElementById('newUserUsername').value.trim();
    var email = document.getElementById('newUserEmail').value.trim();
    var password = document.getElementById('newUserPassword').value;
    var role = document.getElementById('newUserRole').value;
    var errEl = document.getElementById('addUserError');

    if (!name || !username || !email || !password) {
        errEl.textContent = 'All fields are required.';
        errEl.style.display = 'block';
        return;
    }
    if (password.length < 6) {
        errEl.textContent = 'Password must be at least 6 characters.';
        errEl.style.display = 'block';
        return;
    }

    var btn = document.getElementById('btnSubmitUser');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
    errEl.style.display = 'none';

    console.log('>>> Sending POST /api/admin/users');
    fetch('/api/admin/users', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({full_name:name, username:username, email:email, password:password, role:role})
    })
    .then(function(r){
        console.log('>>> Response status:', r.status);
        return r.json();
    })
    .then(function(data) {
        console.log('>>> Response data:', data);
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-check"></i> Create User';
        if (data.status === 'ok') {
            closeAddUserModal();
            swalSuccess('User Created!', 'User "' + username + '" has been created as ' + role + '.');
            loadUsers();
            loadStats();
        } else {
            errEl.textContent = data.message || 'Error creating user.';
            errEl.style.display = 'block';
        }
    })
    .catch(function(err) {
        console.error('>>> submitNewUser fetch error:', err);
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-check"></i> Create User';
        swalError('Network Error', 'Could not connect to server. Check console for details.');
    });
}

// ══════════════════════════════════════════════════════════════
// MODAL: Edit User
// ══════════════════════════════════════════════════════════════
function openEditUserModal(userId) {
    console.log('>>> openEditUserModal called, userId:', userId);
    var user = allUsers.find(function(u){return u.id === userId;});
    if (!user) { console.error('User not found in allUsers:', userId); return; }
    var modal = document.getElementById('editUserModal');
    if (!modal) { console.error('editUserModal not found'); return; }
    modal.style.display = 'flex';
    modal.classList.add('active');
    document.getElementById('editUserId').value = userId;
    document.getElementById('editUserName').value = user.full_name || '';
    document.getElementById('editUserEmail').value = user.email || '';
    document.getElementById('editUserRole').value = user.role || 'student';
    document.getElementById('editUserError').style.display = 'none';
}

function closeEditUserModal() {
    var modal = document.getElementById('editUserModal');
    modal.style.display = 'none';
    modal.classList.remove('active');
}

function submitEditUser() {
    console.log('>>> submitEditUser called');
    var userId = document.getElementById('editUserId').value;
    var name = document.getElementById('editUserName').value.trim();
    var email = document.getElementById('editUserEmail').value.trim();
    var role = document.getElementById('editUserRole').value;
    var errEl = document.getElementById('editUserError');

    console.log('>>> Sending PUT /api/admin/users/' + userId);
    fetch('/api/admin/users/' + userId, {
        method: 'PUT',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({full_name:name, email:email, role:role})
    })
    .then(function(r){
        console.log('>>> Edit response status:', r.status);
        return r.json();
    })
    .then(function(data) {
        console.log('>>> Edit response data:', data);
        if (data.status === 'ok') {
            closeEditUserModal();
            swalSuccess('User Updated!', 'User information has been saved successfully.');
            loadUsers();
            loadStats();
        } else {
            errEl.textContent = data.message || 'Error updating user.';
            errEl.style.display = 'block';
        }
    })
    .catch(function(err) {
        console.error('>>> submitEditUser fetch error:', err);
        swalError('Network Error', 'Could not connect to server. Check console for details.');
    });
}

// ══════════════════════════════════════════════════════════════
// DELETE User
// ══════════════════════════════════════════════════════════════
function confirmDeleteUser(userId, username) {
    swalConfirm(
        'Delete User?',
        'Are you sure you want to delete user "' + username + '"? This action cannot be undone.',
        'Yes, Delete'
    ).then(function(result) {
        if (!result.isConfirmed) return;
        fetch('/api/admin/users/' + userId, {method:'DELETE'})
            .then(function(r){ return r.json(); })
            .then(function(data) {
                if (data.status === 'ok') {
                    swalSuccess('User Deleted!', 'User "' + username + '" has been removed from the system.');
                    loadUsers();
                    loadStats();
                } else {
                    swalError('Delete Failed', data.message || 'Error deleting user.');
                }
            })
            .catch(function(){
                swalError('Network Error', 'Could not connect to server.');
            });
    });
}

// ══════════════════════════════════════════════════════════════
// FILTERS & INIT
// ══════════════════════════════════════════════════════════════
function setupFilters() {
    var btns = document.querySelectorAll('.admin-filter-btn');
    btns.forEach(function(btn) {
        btn.addEventListener('click', function() {
            btns.forEach(function(b){b.classList.remove('active');});
            this.classList.add('active');
            currentFilter = this.getAttribute('data-filter');
            renderUsers();
        });
    });
}

function adminInit() {
    var user = _getUser();
    if (!user || user.role !== 'admin') {
        window.location.href = 'courses.html';
        return;
    }
    console.log('>>> Admin panel initialized for:', user.username);
    setupFilters();
    loadStats();
    loadUsers();
    loadActivity();

    var toggle = document.getElementById('sidebarToggle');
    var sidebar = document.getElementById('sidebar');
    if (toggle && sidebar) {
        toggle.addEventListener('click', function() {
            sidebar.classList.toggle('open');
        });
        document.addEventListener('click', function(e) {
            if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== toggle) {
                sidebar.classList.remove('open');
            }
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', adminInit);
} else {
    adminInit();
}

function logout() {
    localStorage.removeItem('smartcode_user');
    sessionStorage.removeItem('smartcode_user');
    window.location.href = './login.html';
}
