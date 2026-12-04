document.addEventListener('DOMContentLoaded', async function () {

    var userData = JSON.parse(
        localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null'
    );
    var username = userData ? userData.username : null;

    if (userData) {
        var fullName = userData.full_name || userData.name || userData.username || 'User';
        var firstName = fullName.split(' ')[0];
        _setIfExists('sidebarUserName', fullName);
        _setIfExists('sidebarUserUsername', '@' + (userData.username || 'user'));
        _setIfExists('headerUserName', firstName);
        _setIfExists('userName', firstName);
    }

    if (username) {
        try {
            var res = await fetch('/api/dashboard/full?user=' + encodeURIComponent(username));
            var data = await res.json();

            if (data.status === 'ok') {
                _populateStats(data.stats, data.sparkline_week);
                _populateProgress(data.enrollments);
                _populateWelcomeSubtext(data.enrollments);
                _trackActivity(username);

                if (window.Toast) {
                    window.Toast.info('Dashboard Loaded', 'All your data is up to date');
                }
            }
        } catch (e) {
            console.warn('Dashboard API offline.');
            if (window.Toast) {
                window.Toast.warning('Offline Mode', 'Could not reach the server');
            }
        }
    }

    var sidebar = document.getElementById('sidebar');
    var sidebarToggle = document.getElementById('sidebarToggle');

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function () { sidebar.classList.toggle('active'); });
    }

    document.addEventListener('click', function (e) {
        if (window.innerWidth <= 992 && sidebar && sidebar.classList.contains('active')
            && !sidebar.contains(e.target) && (!sidebarToggle || !sidebarToggle.contains(e.target))) {
            sidebar.classList.remove('active');
        }
    });

    var bell = document.getElementById('notificationBell');
    if (bell) bell.addEventListener('click', function () { window.location.href = './notifications.html'; });

    var searchInput = document.getElementById('globalSearch');
    if (searchInput) {
        searchInput.addEventListener('focus', function () {
            this.blur();
            if (window.CommandPalette) window.CommandPalette.show();
        });
    }
});


function _populateStats(stats, sparkline) {
    if (!stats) return;

    var challengesEl = document.getElementById('statChallenges');
    var hoursEl = document.getElementById('statHours');
    var coursesEl = document.getElementById('statCourses');
    var rankEl = document.getElementById('statRank');

    if (challengesEl && window.AnimatedStats) {
        challengesEl.dataset.animateTarget = stats.submissions || 0;
        window.AnimatedStats.counter(challengesEl, stats.submissions || 0, 1500);
    } else {
        _setIfExists('statChallenges', stats.submissions || 0);
    }

    if (hoursEl && window.AnimatedStats) {
        hoursEl.dataset.animateTarget = stats.hours_coded || 0;
        window.AnimatedStats.counter(hoursEl, stats.hours_coded || 0, 1500);
    } else {
        _setIfExists('statHours', stats.hours_coded || 0);
    }

    if (coursesEl && window.AnimatedStats) {
        coursesEl.dataset.animateTarget = stats.courses_enrolled || 0;
        window.AnimatedStats.counter(coursesEl, stats.courses_enrolled || 0, 1200);
    } else {
        _setIfExists('statCourses', stats.courses_enrolled || 0);
    }

    if (rankEl && window.AnimatedStats) {
        rankEl.dataset.animateTarget = stats.rank || 0;
        window.AnimatedStats.counter(rankEl, stats.rank || 0, 1200, '#');
    } else {
        _setIfExists('statRank', '#' + (stats.rank || 0));
    }

    _setIfExists('trendChallenges', stats.submissions > 0 ? stats.submissions + ' total' : 'Get started!');
    _setIfExists('trendHours', stats.hours_coded > 0 ? 'Total contributions' : 'Start coding!');
    _setIfExists('trendCourses', stats.courses_enrolled > 0 ? stats.courses_enrolled + ' in progress' : 'Enroll now!');
    _setIfExists('trendRank', stats.points + ' pts');

    if (sparkline && sparkline.length > 1 && window.AnimatedStats) {
        var sparkContainer = document.getElementById('sparkChallenges');
        if (sparkContainer) {
            window.AnimatedStats.sparkline(sparkContainer, sparkline, '#1D4ED8');
        }
        var sparkHours = document.getElementById('sparkHours');
        if (sparkHours) {
            window.AnimatedStats.sparkline(sparkHours, sparkline, '#10b981');
        }
    }

    var streakDisplay = document.getElementById('streakDisplay');
    if (streakDisplay && window.AnimatedStats) {
        window.AnimatedStats.streak(streakDisplay, stats.streak || 0);
    }
}


function _populateWelcomeSubtext(enrollments) {
    var el = document.getElementById('welcomeSubtext');
    if (!el) return;
    if (enrollments && enrollments.length > 0) {
        var top = enrollments[0];
        el.textContent = "You're " + (top.progress_percentage || 0) + '% through ' + (top.title || 'your course') + ' — keep going! 🐍';
    } else {
        el.textContent = 'Start your coding journey today! 🐍';
    }
}


function _populateProgress(enrollments) {
    var container = document.getElementById('progressContainer');
    if (!container) return;

    if (!enrollments || !enrollments.length) {
        container.innerHTML = '<div style="text-align:center;padding:1.5rem;color:#94a3b8;"><i class="fas fa-inbox" style="font-size:1.5rem;margin-bottom:8px;display:block;opacity:0.4;"></i>No enrolled courses yet</div>';
        return;
    }

    container.innerHTML = enrollments.map(function(enr, i) {
        return '<div class="progress-item">' +
            '<div class="course-meta">' +
                '<span class="course-icon">📚</span>' +
                '<div class="course-detail">' +
                    '<h4>' + _esc(enr.title) + '</h4>' +
                    '<span>' + (enr.progress_percentage || 0) + '%</span>' +
                '</div>' +
                '<span class="progress-percent">' + (enr.progress_percentage || 0) + '%</span>' +
            '</div>' +
            '<div class="progress-bar-bg">' +
                '<div class="progress-fill" style="width:0%;transition:width 0.8s ease;" data-target="' + (enr.progress_percentage || 0) + '"></div>' +
            '</div>' +
        '</div>';
    }).join('');

    setTimeout(function() {
        container.querySelectorAll('.progress-fill').forEach(function(fill) {
            fill.style.width = fill.dataset.target + '%';
        });
    }, 200);
}


function _trackActivity(username) {
    fetch('/api/activity/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username }),
    }).catch(function () {});
}


function _esc(s) {
    var d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
}


function _setIfExists(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
}


function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    }
}
