/**
 * Animated Dashboard Stats
 * Counting animations, sparkline mini-charts, streak counter
 */
(function () {
    'use strict';

    function animateCounter(element, target, duration, prefix, suffix) {
        prefix = prefix || '';
        suffix = suffix || '';
        duration = duration || 1500;
        target = parseInt(target) || 0;

        var start = 0;
        var startTime = null;

        function easeOutExpo(t) {
            return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        }

        function step(timestamp) {
            if (!startTime) startTime = timestamp;
            var progress = Math.min((timestamp - startTime) / duration, 1);
            var current = Math.floor(easeOutExpo(progress) * target);
            element.textContent = prefix + current.toLocaleString('en-US') + suffix;

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                element.textContent = prefix + target.toLocaleString('en-US') + suffix;
            }
        }

        requestAnimationFrame(step);
    }

    function createSparkline(container, data, color) {
        if (!container || !data || !data.length) return;
        color = color || '#1D4ED8';

        var width = container.offsetWidth || 120;
        var height = 32;
        var max = Math.max.apply(null, data);
        var min = Math.min.apply(null, data);
        var range = max - min || 1;

        var points = data.map(function (val, i) {
            var x = (i / (data.length - 1)) * width;
            var y = height - ((val - min) / range) * (height - 4) - 2;
            return x + ',' + y;
        });

        var gradientId = 'spark-' + Math.random().toString(36).substr(2, 6);

        var svg = '<svg width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">' +
            '<defs><linearGradient id="' + gradientId + '" x1="0%" y1="0%" x2="0%" y2="100%">' +
                '<stop offset="0%" stop-color="' + color + '" stop-opacity="0.3"/>' +
                '<stop offset="100%" stop-color="' + color + '" stop-opacity="0"/>' +
            '</linearGradient></defs>' +
            '<polygon points="0,' + height + ' ' + points.join(' ') + ' ' + width + ',' + height + '" fill="url(#' + gradientId + ')"/>' +
            '<polyline points="' + points.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<circle cx="' + points[points.length - 1].split(',')[0] + '" cy="' + points[points.length - 1].split(',')[1] + '" r="3" fill="' + color + '"/>' +
        '</svg>';

        container.innerHTML = svg;
    }

    function addStreakFire(element, streakDays) {
        if (!element || !streakDays) return;

        var fire = document.createElement('div');
        fire.className = 'streak-fire';
        fire.style.cssText = 'display:inline-flex;align-items:center;gap:6px;';

        var intensity = streakDays >= 30 ? 'legendary' : streakDays >= 7 ? 'hot' : 'warm';
        var colors = {
            warm: '#F59E0B',
            hot: '#F97316',
            legendary: '#1D4ED8',
        };

        fire.innerHTML =
            '<span style="font-size:1.4rem;animation:fireFlicker 0.6s infinite alternate;">' +
                (streakDays >= 30 ? '👑' : '🔥') +
            '</span>' +
            '<span style="font-weight:800;color:' + colors[intensity] + ';font-size:1.1rem;">' + streakDays + '</span>' +
            '<span style="font-size:0.7rem;color:#94a3b8;">day streak</span>';

        element.appendChild(fire);
    }

    function initDashboardAnimations() {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    var el = entry.target;
                    var target = el.dataset.animateTarget || el.textContent.replace(/[^0-9]/g, '');
                    var prefix = el.dataset.animatePrefix || '';
                    var suffix = el.dataset.animateSuffix || '';
                    animateCounter(el, parseInt(target), 1500, prefix, suffix);
                    observer.unobserve(el);
                }
            });
        }, { threshold: 0.3 });

        document.querySelectorAll('[data-animate-target]').forEach(function (el) {
            observer.observe(el);
        });
    }

    function _injectFireCSS() {
        if (document.getElementById('animated-stats-css')) return;
        var s = document.createElement('style');
        s.id = 'animated-stats-css';
        s.textContent = '@keyframes fireFlicker { from { transform:scale(1) rotate(-3deg); } to { transform:scale(1.15) rotate(3deg); } }';
        document.head.appendChild(s);
    }

    _injectFireCSS();

    window.AnimatedStats = {
        counter: animateCounter,
        sparkline: createSparkline,
        streak: addStreakFire,
        init: initDashboardAnimations,
    };
})();
