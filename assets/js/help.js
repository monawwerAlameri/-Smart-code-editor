/**
 * Help Page — sidebar user info from localStorage, search via API
 */
document.addEventListener('DOMContentLoaded', function () {

    var toggle = document.getElementById('sidebarToggle');
    var sidebar = document.getElementById('sidebar');

    if (toggle && sidebar) {
        toggle.addEventListener('click', function(e) {
            e.preventDefault(); e.stopPropagation();
            sidebar.classList.toggle('active');
            toggle.textContent = sidebar.classList.contains('active') ? '\u2715' : '\u2630';
        });

        document.addEventListener('click', function(e) {
            if (window.innerWidth <= 992 && sidebar.classList.contains('active')
                && !sidebar.contains(e.target) && !toggle.contains(e.target)) {
                sidebar.classList.remove('active');
                toggle.textContent = '\u2630';
            }
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 992) {
                sidebar.classList.remove('active');
                toggle.textContent = '\u2630';
            }
        });
    }

    var bell = document.getElementById('notificationBell');
    if (bell) bell.addEventListener('click', function() { window.location.href = './notifications.html'; });

    var heroSearch = document.getElementById('heroSearch');
    var globalSearch = document.getElementById('globalSearch');

    async function performSearch(query) {
        if (!query) return;
        try {
            var url = (window.API ? window.API.BASE_URL : '/api') + '/help/search?q=' + encodeURIComponent(query);
            var res = await fetch(url);
            var data = await res.json();
            var resultsContainer = document.getElementById('searchResults');
            if (data.status === 'ok' && data.results && data.results.length) {
                if (resultsContainer) {
                    resultsContainer.style.display = 'block';
                    resultsContainer.innerHTML = '<h3 style="margin-bottom:1rem">Search Results (' + data.results.length + ')</h3>' +
                        data.results.map(function(r) {
                            return '<div class="card" style="padding:1rem;margin-bottom:0.75rem">' +
                                '<strong>' + _esc(r.title) + '</strong>' +
                                (r.tags ? '<div style="margin-top:6px">' + r.tags.map(function(t) { return '<span class="badge" style="margin-right:4px">' + _esc(t) + '</span>'; }).join('') + '</div>' : '') +
                            '</div>';
                        }).join('');
                } else {
                    alert('Found ' + data.results.length + ' results for: ' + query);
                }
            } else {
                if (resultsContainer) {
                    resultsContainer.style.display = 'block';
                    resultsContainer.innerHTML = '<p style="color:#94a3b8;text-align:center">No results found for "' + _esc(query) + '"</p>';
                } else {
                    alert('No results found for: ' + query);
                }
            }
        } catch (err) {
            console.error(err);
            alert('Search failed — server may be offline.');
        }
    }

    if (heroSearch) {
        heroSearch.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') performSearch(this.value.trim());
        });
    }

    if (globalSearch) {
        globalSearch.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') performSearch(this.value.trim());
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

function _esc(s) {
    var d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
}
