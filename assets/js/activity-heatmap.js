/**
 * GitHub-style Activity Heatmap
 * Shows coding activity over the last 6 months
 * Renders in a container with id="activityHeatmap"
 */
(function () {
    'use strict';

    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var DAYS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
    var CELL_SIZE = 13;
    var CELL_GAP = 3;
    var WEEKS = 26;

    function _getColor(level) {
        var colors = [
            'rgba(29,78,216,0.08)',
            'rgba(14,165,233,0.30)',
            'rgba(14,165,233,0.55)',
            'rgba(29,78,216,0.75)',
            'rgba(30,58,138,0.95)',
        ];
        return colors[Math.min(level, 4)];
    }

    function _dateKey(d) {
        return d.toISOString().split('T')[0];
    }

    function render(containerId, activityData) {
        var container = document.getElementById(containerId);
        if (!container) return;

        var dataMap = {};
        if (activityData && activityData.length) {
            activityData.forEach(function (d) {
                dataMap[d.date] = d.count || 0;
            });
        }

        var today = new Date();
        var startDate = new Date(today);
        startDate.setDate(startDate.getDate() - (WEEKS * 7));
        var dayOfWeek = startDate.getDay();
        startDate.setDate(startDate.getDate() - dayOfWeek);

        var totalWidth = (WEEKS + 1) * (CELL_SIZE + CELL_GAP) + 40;
        var totalHeight = 7 * (CELL_SIZE + CELL_GAP) + 30;

        var svg = '<svg width="100%" viewBox="0 0 ' + totalWidth + ' ' + totalHeight + '" style="font-family:Inter,system-ui,sans-serif;">';

        for (var di = 0; di < 7; di++) {
            if (DAYS[di]) {
                svg += '<text x="0" y="' + (di * (CELL_SIZE + CELL_GAP) + CELL_SIZE + 18) + '" fill="#94a3b8" font-size="9">' + DAYS[di] + '</text>';
            }
        }

        var currentDate = new Date(startDate);
        var weekIdx = 0;
        var lastMonth = -1;

        while (currentDate <= today) {
            var dow = currentDate.getDay();
            var key = _dateKey(currentDate);
            var count = dataMap[key] || 0;
            var level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;
            var x = weekIdx * (CELL_SIZE + CELL_GAP) + 32;
            var y = dow * (CELL_SIZE + CELL_GAP) + 16;

            var month = currentDate.getMonth();
            if (dow === 0 && month !== lastMonth) {
                svg += '<text x="' + x + '" y="10" fill="#94a3b8" font-size="9">' + MONTHS[month] + '</text>';
                lastMonth = month;
            }

            var tooltip = key + ': ' + count + ' contribution' + (count !== 1 ? 's' : '');
            svg += '<rect x="' + x + '" y="' + y + '" width="' + CELL_SIZE + '" height="' + CELL_SIZE + '" rx="3" ry="3" fill="' + _getColor(level) + '" data-date="' + key + '" data-count="' + count + '" style="cursor:pointer;transition:all 0.15s;">';
            svg += '<title>' + tooltip + '</title>';
            svg += '</rect>';

            if (dow === 6) weekIdx++;
            currentDate.setDate(currentDate.getDate() + 1);
        }

        var legendX = totalWidth - 120;
        var legendY = totalHeight - 10;
        svg += '<text x="' + (legendX - 30) + '" y="' + legendY + '" fill="#94a3b8" font-size="9">Less</text>';
        for (var li = 0; li < 5; li++) {
            svg += '<rect x="' + (legendX + li * (CELL_SIZE + 2)) + '" y="' + (legendY - 10) + '" width="' + CELL_SIZE + '" height="' + CELL_SIZE + '" rx="3" fill="' + _getColor(li) + '"/>';
        }
        svg += '<text x="' + (legendX + 5 * (CELL_SIZE + 2) + 4) + '" y="' + legendY + '" fill="#94a3b8" font-size="9">More</text>';

        svg += '</svg>';

        var totalContributions = 0;
        Object.keys(dataMap).forEach(function (k) { totalContributions += dataMap[k]; });

        container.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">' +
                '<span style="font-size:0.8rem;color:#64748b;">' + totalContributions + ' contributions in the last 6 months</span>' +
            '</div>' +
            '<div style="overflow-x:auto;padding:4px 0;">' + svg + '</div>';

        container.querySelectorAll('rect[data-date]').forEach(function (rect) {
            rect.addEventListener('mouseenter', function () {
                this.style.stroke = '#1D4ED8';
                this.style.strokeWidth = '2';
            });
            rect.addEventListener('mouseleave', function () {
                this.style.stroke = 'none';
            });
        });
    }

    async function loadAndRender(containerId) {
        var userData = JSON.parse(localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null');
        var username = userData ? userData.username : null;

        if (!username) {
            render(containerId, []);
            return;
        }

        try {
            var res = await fetch('/api/activity/heatmap?user=' + encodeURIComponent(username)).then(function(r) { return r.json(); });
            render(containerId, res.activity || []);
        } catch (e) {
            render(containerId, []);
        }
    }

    window.ActivityHeatmap = {
        render: render,
        load: loadAndRender,
    };
})();
