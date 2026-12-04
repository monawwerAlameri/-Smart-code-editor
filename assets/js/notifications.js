/**
 * Notifications Page — fully dynamic from API
 * Always replaces static HTML with API data.
 */
document.addEventListener('DOMContentLoaded', async function () {

    var sidebar = document.getElementById('sidebar');
    var sidebarToggle = document.getElementById('sidebarToggle');

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() { sidebar.classList.toggle('active'); });
    }

    document.addEventListener('click', function(e) {
        if (window.innerWidth <= 992 && sidebar && sidebar.classList.contains('active')
            && !sidebar.contains(e.target) && (!sidebarToggle || !sidebarToggle.contains(e.target))) {
            sidebar.classList.remove('active');
        }
    });

    var userData = JSON.parse(
        localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null'
    );
    var username = userData ? userData.username : null;
    if (!username) return;

    var container = document.getElementById('notificationsContainer');
    var emptyEl = document.getElementById('emptyState');

    try {
        var res = await window.API.notifications.list(username);
        var notes = res.notifications || [];
        var unread = res.unread || 0;

        document.querySelectorAll('.badge-count, .badge-danger').forEach(function(el) {
            el.textContent = String(unread);
            el.style.display = unread > 0 ? '' : 'none';
        });

        var totalEl = document.getElementById('notifTotalCount');
        if (totalEl) totalEl.textContent = notes.length + ' notifications';

        var unreadEl = document.getElementById('notifUnreadCount');
        if (unreadEl) unreadEl.textContent = unread + ' unread';

        if (container) {
            if (!notes.length) {
                container.innerHTML = '';
                if (emptyEl) emptyEl.style.display = 'block';
                return;
            }

            var icons = { achievement: '\uD83C\uDFC5', system: '\uD83E\uDD16', challenge: '\uD83C\uDFAF', info: '\u2139\uFE0F', course: '\uD83D\uDCDA', streak: '\uD83D\uDD25' };
            container.innerHTML = notes.map(function(n) {
                var timeAgo = _notifTimeAgo(n.created_at);
                return '<div class="card notification-item' + (!n.read ? ' unread' : '') + '" data-type="' + (n.type || 'info') + '" data-id="' + n.id + '" style="display:flex;gap:1.2rem;align-items:flex-start;margin-bottom:1rem;padding:1.25rem;opacity:' + (n.read ? '0.65' : '1') + ';">' +
                    '<div style="font-size:2rem;min-width:36px;text-align:center">' + (icons[n.type] || '\u2139\uFE0F') + '</div>' +
                    '<div style="flex:1">' +
                        '<strong style="font-size:0.95rem">' + _esc(n.title) + '</strong>' +
                        '<div style="color:#666;font-size:0.85rem;margin-top:4px">' + _esc(n.message) + '</div>' +
                        '<div style="color:#94a3b8;font-size:0.72rem;margin-top:6px">' + timeAgo + '</div>' +
                    '</div>' +
                    (!n.read
                        ? '<button onclick="markRead(' + n.id + ', this)" style="background:#1D4ED8;color:#fff;border:none;padding:0.4rem 1rem;border-radius:20px;cursor:pointer;font-size:0.8rem;white-space:nowrap">Mark read</button>'
                        : '<span style="color:#10b981;font-size:0.8rem">\u2713 Read</span>') +
                '</div>';
            }).join('');
        }
    } catch (e) {
        console.warn('Notifications API offline', e);
        if (container) {
            container.innerHTML = '<div class="card" style="text-align:center;padding:2rem;color:#94a3b8"><p>Could not load notifications. Server offline.</p></div>';
        }
    }
});

function _notifTimeAgo(dateStr) {
    if (!dateStr) return '';
    var diff = Date.now() - new Date(dateStr).getTime();
    var mins = Math.floor(diff / 60000);
    var hours = Math.floor(diff / 3600000);
    var days = Math.floor(diff / 86400000);
    if (mins < 2) return 'just now';
    if (hours < 1) return mins + 'm ago';
    if (days < 1) return hours + 'h ago';
    if (days < 30) return days + 'd ago';
    return new Date(dateStr).toLocaleDateString('en-US');
}

async function markRead(id, btn) {
    try {
        await window.API.notifications.markRead(id);
        var card = btn.closest('.notification-item, .notification-card');
        if (card) {
            card.style.opacity = '0.65';
            card.classList.remove('unread');
        }
        btn.outerHTML = '<span style="color:#10b981;font-size:0.8rem">\u2713 Read</span>';

        var badges = document.querySelectorAll('.badge-count, .badge-danger');
        badges.forEach(function(el) {
            var c = parseInt(el.textContent) - 1;
            if (c < 0) c = 0;
            el.textContent = String(c);
            el.style.display = c > 0 ? '' : 'none';
        });
    } catch (e) {
        console.warn('Could not mark as read', e);
    }
}

function markAllAsRead() {
    document.querySelectorAll('.notification-item.unread').forEach(function(card) {
        card.classList.remove('unread');
        card.style.opacity = '0.65';
        var btn = card.querySelector('button[onclick^="markRead"]');
        if (btn) {
            var id = card.dataset.id;
            if (id) {
                window.API.notifications.markRead(id).catch(function(){});
            }
            btn.outerHTML = '<span style="color:#10b981;font-size:0.8rem">\u2713 Read</span>';
        }
    });
    document.querySelectorAll('.badge-count, .badge-danger').forEach(function(el) {
        el.textContent = '0';
        el.style.display = 'none';
    });
}

function clearAll() {
    var container = document.getElementById('notificationsContainer');
    if (container) container.innerHTML = '';
    var empty = document.getElementById('emptyState');
    if (empty) empty.style.display = 'block';
    document.querySelectorAll('.badge-count, .badge-danger').forEach(function(el) {
        el.textContent = '0';
        el.style.display = 'none';
    });
}

function filterNotifications(type) {
    document.querySelectorAll('.filter-tab').forEach(function(t) { t.classList.remove('active'); });
    var activeTab = document.querySelector('.filter-tab[onclick*="' + type + '"]');
    if (activeTab) activeTab.classList.add('active');

    document.querySelectorAll('.notification-item').forEach(function(card) {
        if (type === 'all') {
            card.style.display = '';
        } else if (type === 'unread') {
            card.style.display = card.classList.contains('unread') ? '' : 'none';
        } else {
            card.style.display = card.dataset.type === type ? '' : 'none';
        }
    });
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    }
}

function _esc(s) {
    var d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
}
