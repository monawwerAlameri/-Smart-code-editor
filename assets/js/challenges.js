/**
 * Challenges Page — full backend API integration
 * Loads challenges from Flask API, updates stat cards dynamically, supports filtering.
 */

var _allChallenges = [];
var _userSolvedIds = new Set();

var _userData = JSON.parse(
    localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null'
);
var _username = _userData ? _userData.username : null;

function _esc(s) {
    var d = document.createElement('div');
    d.textContent = String(s || '');
    return d.innerHTML;
}

function _diffBadge(diff) {
    var map = { easy: 'badge-success', medium: 'badge-warning', hard: 'badge-danger', expert: 'badge-danger' };
    return '<span class="badge ' + (map[diff] || '') + '">' + _esc(diff) + '</span>';
}

function _buildCard(ch) {
    var solved = _userSolvedIds.has(ch.id);
    var icon = solved ? '✓' : '○';
    var label = solved
        ? '<span style="color:var(--color-success);font-weight:600;font-size:0.875rem">Solved</span>'
        : '<span style="color:var(--color-gray-500);font-weight:600;font-size:0.875rem">Not Started</span>';
    var cat = ch.category ? '<span class="badge" style="background:var(--color-info);color:white">' + _esc(ch.category) + '</span>' : '';

    return '<div class="card challenge-card" style="transition:all 0.3s;cursor:pointer;" ' +
        'data-title="' + _esc(ch.title).toLowerCase() + '" ' +
        'data-difficulty="' + (ch.difficulty || '').toLowerCase() + '" ' +
        'data-category="' + (ch.category || '').toLowerCase() + '" ' +
        'data-solved="' + (solved ? 'solved' : 'unsolved') + '" ' +
        'onclick="window.location.href=\'./editor.html?challenge=' + ch.id + '\'">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:2rem">' +
            '<div style="flex:1">' +
                '<div style="display:flex;align-items:center;gap:1rem;margin-bottom:1rem;flex-wrap:wrap">' +
                    '<h3 style="color:var(--color-gray-900);margin:0">' + _esc(ch.title) + '</h3>' +
                    _diffBadge((ch.difficulty || 'easy').toLowerCase()) + cat +
                '</div>' +
                '<p style="color:var(--color-gray-600);margin-bottom:1rem">' + _esc(ch.description || ch.title || '') + '</p>' +
                '<div style="display:flex;gap:2rem;font-size:0.875rem;color:var(--color-gray-500)">' +
                    '<span>\uD83C\uDFAF ' + _esc(ch.points || 10) + ' pts</span>' +
                '</div>' +
            '</div>' +
            '<div style="text-align:right">' +
                '<div style="font-size:2rem;margin-bottom:0.5rem">' + icon + '</div>' + label +
            '</div>' +
        '</div></div>';
}

function _renderChallenges(list) {
    var container = document.getElementById('challengesContainer');
    if (!container) return;
    if (!list.length) {
        container.innerHTML = '<div class="card" style="text-align:center;padding:3rem;color:var(--color-gray-500)">' +
            '<div style="font-size:3rem;margin-bottom:1rem">\uD83D\uDD0D</div>' +
            '<p>No challenges found matching your filters.</p></div>';
        return;
    }
    container.innerHTML = list.map(_buildCard).join('');
}

function _updateChallengeStats() {
    var total = _allChallenges.length;
    var solved = 0;
    var inProgress = 0;
    _allChallenges.forEach(function(ch) {
        if (_userSolvedIds.has(ch.id)) solved++;
    });
    var remaining = total - solved;

    var el1 = document.getElementById('statSolved');
    var el2 = document.getElementById('statInProgress');
    var el3 = document.getElementById('statRemaining');
    var el4 = document.getElementById('statTotalChallenges');

    if (el1) el1.textContent = String(solved);
    if (el2) el2.textContent = String(inProgress);
    if (el3) el3.textContent = String(remaining);
    if (el4) el4.textContent = String(total);

    var badge = document.getElementById('sidebarChallengeCount');
    if (badge && total > 0) {
        badge.textContent = String(total);
        badge.style.display = '';
    }
}

function _applyFilters() {
    var search = (document.getElementById('searchInput') ? document.getElementById('searchInput').value : '').toLowerCase();
    var diff = (document.getElementById('difficultyFilter') ? document.getElementById('difficultyFilter').value : '').toLowerCase();
    var topic = (document.getElementById('topicFilter') ? document.getElementById('topicFilter').value : '').toLowerCase();
    var status = (document.getElementById('statusFilter') ? document.getElementById('statusFilter').value : '').toLowerCase();

    var filtered = _allChallenges.filter(function(ch) {
        var title = (ch.title || '').toLowerCase();
        var desc = (ch.description || '').toLowerCase();
        var category = (ch.category || '').toLowerCase();
        var isSolved = _userSolvedIds.has(ch.id) ? 'solved' : 'unsolved';

        if (search && title.indexOf(search) === -1 && desc.indexOf(search) === -1) return false;
        if (diff && (ch.difficulty || '').toLowerCase() !== diff) return false;
        if (topic && category.indexOf(topic) === -1) return false;
        if (status && isSolved !== status) return false;
        return true;
    });

    _renderChallenges(filtered);
}

document.addEventListener('DOMContentLoaded', async function () {

    var sidebar = document.getElementById('sidebar');
    var sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            sidebar.classList.toggle('active');
            sidebarToggle.textContent = sidebar.classList.contains('active') ? '\u2715' : '\u2630';
        });
    }
    document.addEventListener('click', function(e) {
        if (window.innerWidth <= 992 && sidebar && sidebar.classList.contains('active')
            && !sidebar.contains(e.target) && (!sidebarToggle || !sidebarToggle.contains(e.target))) {
            sidebar.classList.remove('active');
            if (sidebarToggle) sidebarToggle.textContent = '\u2630';
        }
    });

    document.getElementById('notificationBell') && document.getElementById('notificationBell').addEventListener('click', function() {
        window.location.href = './notifications.html';
    });

    if (_username) {
        try {
            var subRes = await window.API.submissions.list(_username);
            (subRes.submissions || []).forEach(function(s) {
                if (s.status === 'accepted' && s.challenge_id) {
                    _userSolvedIds.add(s.challenge_id);
                }
            });
        } catch (e) {
            console.warn('Could not load user submissions', e);
        }
    }

    try {
        var res = await window.API.challenges.list();
        _allChallenges = res.challenges || [];

        if (_allChallenges.length > 0) {
            _renderChallenges(_allChallenges);
        }
        _updateChallengeStats();
    } catch (e) {
        console.warn('Challenges API offline — keeping static content.', e);
    }

    ['searchInput', 'difficultyFilter', 'topicFilter', 'statusFilter'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', _applyFilters);
            el.addEventListener('change', _applyFilters);
        }
    });

    var globalSearch = document.getElementById('globalSearch');
    if (globalSearch) {
        globalSearch.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                var q = this.value.trim();
                if (q) {
                    var searchInput = document.getElementById('searchInput');
                    if (searchInput) {
                        searchInput.value = q;
                        _applyFilters();
                    }
                }
            }
        });
    }
});

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    }
}

function openAddChallengeModal() {
    var modal = document.getElementById('addChallengeModal');
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function closeAddChallengeModal() {
    var modal = document.getElementById('addChallengeModal');
    if (modal) modal.style.display = 'none';
    document.body.style.overflow = '';
    var fb = document.getElementById('addChallengeFeedback');
    if (fb) fb.style.display = 'none';
    var form = document.getElementById('addChallengeForm');
    if (form) form.reset();
}

function _showChallengeFeedback(msg, type) {
    var el = document.getElementById('addChallengeFeedback');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    el.style.background = type === 'success' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)';
    el.style.color = type === 'success' ? '#059669' : '#dc2626';
    el.style.border = '1px solid ' + (type === 'success' ? '#059669' : '#dc2626');
}

document.addEventListener('DOMContentLoaded', function () {
    var role = _userData ? _userData.role : null;
    var addBtn = document.getElementById('addChallengeBtn');
    if (addBtn) {
        var shouldShow = (role === 'admin' || role === 'instructor');
        addBtn.style.setProperty('display', shouldShow ? 'inline-flex' : 'none', 'important');
        addBtn.onclick = openAddChallengeModal;
    }

    var modal = document.getElementById('addChallengeModal');
    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target === this) closeAddChallengeModal();
        });
    }

    var form = document.getElementById('addChallengeForm');
    if (form) {
        form.addEventListener('submit', async function (e) {
            e.preventDefault();
            var btn = document.getElementById('saveChallengBtn');
            if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'; }

            var data = {
                title:        (document.getElementById('newChallengeTitle') || {}).value || '',
                description:  (document.getElementById('newChallengeDesc') || {}).value || '',
                difficulty:   (document.getElementById('newChallengeDiff') || {}).value || 'easy',
                category:     (document.getElementById('newChallengeCategory') || {}).value || 'General',
                starter_code: (document.getElementById('newChallengeCode') || {}).value || '',
                points:       parseInt((document.getElementById('newChallengePoints') || {}).value || '10'),
            };

            if (!data.title.trim() || !data.description.trim()) {
                _showChallengeFeedback('Title and description are required.', 'error');
                if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Save Challenge'; }
                return;
            }

            try {
                var res = await window.API.challenges.create(data);
                _showChallengeFeedback(res.message || 'Challenge created successfully!', 'success');
                setTimeout(async function() {
                    closeAddChallengeModal();
                    var reload = await window.API.challenges.list();
                    _allChallenges = reload.challenges || [];
                    _renderChallenges(_allChallenges);
                    _updateChallengeStats();
                }, 1200);
            } catch (err) {
                _showChallengeFeedback(err.message || 'Failed to create challenge.', 'error');
            } finally {
                if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Save Challenge'; }
            }
        });
    }
});
