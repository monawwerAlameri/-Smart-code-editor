/**
 * Leaderboard Page — fully dynamic from API
 */
document.addEventListener('DOMContentLoaded', async function () {

    var sidebar = document.getElementById('sidebar');
    var sidebarToggle = document.getElementById('sidebarToggle');

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() {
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

    window.addEventListener('resize', function() {
        if (window.innerWidth > 992 && sidebar) {
            sidebar.classList.remove('active');
            if (sidebarToggle) sidebarToggle.textContent = '\u2630';
        }
    });

    document.getElementById('notificationBell') && document.getElementById('notificationBell').addEventListener('click', function() {
        window.location.href = './notifications.html';
    });

    try {
        var res = await window.API.leaderboard();
        var allEntries = res.leaderboard || [];
        var entries = allEntries.slice(0, 10); // Show only top 10

        if (!entries.length) return;

        var podiumContainer = document.getElementById('podiumContainer');
        if (podiumContainer && entries.length >= 3) {
            var medals = ['\uD83E\uDD48', '\uD83E\uDD47', '\uD83E\uDD49'];
            var order = [1, 0, 2];
            podiumContainer.innerHTML = order.map(function(idx) {
                var e = entries[idx];
                if (!e) return '';
                var isFirst = idx === 0;
                var initials = (e.name || e.username || '').split(' ').map(function(w) { return w[0]; }).join('').toUpperCase().slice(0, 2);
                return '<div class="podium-place" style="text-align:center;flex:1;' + (isFirst ? 'transform:scale(1.1);' : '') + '">' +
                    '<div style="font-size:' + (isFirst ? '2.5rem' : '2rem') + '">' + medals[idx] + '</div>' +
                    '<div style="width:' + (isFirst ? '80px' : '60px') + ';height:' + (isFirst ? '80px' : '60px') + ';border-radius:50%;background:linear-gradient(135deg,#1D4ED8,#0EA5E9);display:flex;align-items:center;justify-content:center;margin:10px auto;color:white;font-weight:700;font-size:' + (isFirst ? '1.4rem' : '1rem') + '">' + _esc(initials) + '</div>' +
                    '<div style="font-weight:700;color:#0F172A">' + _esc(e.name || e.username) + '</div>' +
                    '<div style="font-size:0.8rem;color:#64748B">@' + _esc(e.username) + '</div>' +
                    '<div style="font-weight:700;color:#D97706;margin-top:6px">' + (e.points || 0).toLocaleString('en-US') + ' pts</div>' +
                    '<div style="font-size:0.8rem;color:#64748B">' + (e.solved || 0) + ' solved</div>' +
                '</div>';
            }).join('');
        }

        var tableBody = document.getElementById('leaderboardTableBody');
        if (tableBody) {
            tableBody.innerHTML = entries.map(function(e) {
                var initials = (e.name || e.username || '').split(' ').map(function(w) { return w[0]; }).join('').toUpperCase().slice(0, 2);
                var rankStyle = e.rank <= 3 ? 'color:#D97706;font-weight:800' : 'color:#64748B;font-weight:600';
                return '<tr>' +
                    '<td style="' + rankStyle + '">#' + e.rank + '</td>' +
                    '<td>' + (e.country || '\uD83C\uDF10') + '</td>' +
                    '<td><div style="display:flex;align-items:center;gap:10px">' +
                        '<div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#1D4ED8,#0EA5E9);display:flex;align-items:center;justify-content:center;color:white;font-weight:600;font-size:0.75rem">' + _esc(initials) + '</div>' +
                        '<div><strong>' + _esc(e.name || e.username) + '</strong><div style="font-size:0.75rem;color:#64748B">@' + _esc(e.username) + '</div></div>' +
                    '</div></td>' +
                    '<td style="font-weight:700;color:#1D4ED8">' + (e.points || 0).toLocaleString('en-US') + '</td>' +
                    '<td>' + (e.solved || 0) + '</td>' +
                '</tr>';
            }).join('');
        }

        var mobileContainer = document.getElementById('mobileLeaderboard');
        if (mobileContainer) {
            var medals = ['\uD83E\uDD47', '\uD83E\uDD48', '\uD83E\uDD49'];
            mobileContainer.innerHTML = entries.map(function(e) {
                var initials = (e.name || e.username || '').split(' ').map(function(w) { return w[0]; }).join('').toUpperCase().slice(0, 2);
                var medal = e.rank <= 3 ? medals[e.rank - 1] : '';
                return '<div class="mobile-rank-card">' +
                    '<div class="mobile-rank-header"><div class="mobile-rank">' +
                        '<span class="mobile-rank-number">' + e.rank + '</span>' +
                        (medal ? '<span class="mobile-rank-badge">' + medal + '</span>' : '') +
                    '</div></div>' +
                    '<div class="mobile-user-info">' +
                        '<div class="mobile-avatar">' + _esc(initials) + '</div>' +
                        '<div class="mobile-user-details"><h4>' + _esc(e.name || e.username) + '</h4><p>@' + _esc(e.username) + '</p></div>' +
                    '</div>' +
                    '<div class="mobile-stats-grid">' +
                        '<div class="mobile-stat-item"><div class="mobile-stat-label">Solved</div><div class="mobile-stat-value">' + (e.solved || 0) + '</div></div>' +
                        '<div class="mobile-stat-item"><div class="mobile-stat-label">Points</div><div class="mobile-stat-value points">' + (e.points || 0).toLocaleString('en-US') + '</div></div>' +
                    '</div></div>';
            }).join('');
        }

        var userData = JSON.parse(localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null');
        if (userData) {
            var myEntry = allEntries.find(function(e) { return e.username === userData.username; });
            var userRankEl = document.getElementById('userRankRow');
            if (userRankEl && myEntry) {
                var initials = (myEntry.name || myEntry.username || '').split(' ').map(function(w) { return w[0]; }).join('').toUpperCase().slice(0, 2);
                userRankEl.innerHTML =
                    '<td style="font-weight:800;color:#10b981">#' + myEntry.rank + '</td>' +
                    '<td>' + (myEntry.country || '\uD83C\uDF10') + '</td>' +
                    '<td><div style="display:flex;align-items:center;gap:10px">' +
                        '<div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#10b981,#059669);display:flex;align-items:center;justify-content:center;color:white;font-weight:600;font-size:0.75rem">' + _esc(initials) + '</div>' +
                        '<div><strong>' + _esc(myEntry.name || myEntry.username) + ' (You)</strong></div>' +
                    '</div></td>' +
                    '<td style="font-weight:700;color:#10b981">' + (myEntry.points || 0).toLocaleString('en-US') + '</td>' +
                    '<td>' + (myEntry.solved || 0) + '</td>';
            } else if (userRankEl) {
                userRankEl.innerHTML = '<td colspan="5" style="text-align:center;color:#94a3b8">Submit solutions to appear on the leaderboard!</td>';
            }
        }
    } catch (e) {
        console.warn('Leaderboard API offline', e);
    }
});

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
