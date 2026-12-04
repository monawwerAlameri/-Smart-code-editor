/**
 * KODEX Studio — Submissions Page
 * Loads submissions from Flask API, supports filtering + code view modal.
 */
document.addEventListener('DOMContentLoaded', async function () {

    // ── Sidebar toggle ────────────────────────────────────────────────────────
    const sidebar       = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('active'));
    }
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 992 && sidebar?.classList.contains('active')
            && !sidebar.contains(e.target) && !sidebarToggle?.contains(e.target)) {
            sidebar.classList.remove('active');
        }
    });

    // ── User info ─────────────────────────────────────────────────────────────
    const userData = JSON.parse(
        localStorage.getItem('smartcode_user') ||
        sessionStorage.getItem('smartcode_user') || 'null'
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

    // ── Notification bell ─────────────────────────────────────────────────────
    document.getElementById('notificationBell')?.addEventListener('click', () => {
        window.location.href = './notifications.html';
    });

    // ── DOM refs ──────────────────────────────────────────────────────────────
    const loadingEl  = document.getElementById('submissionsLoading');
    const emptyEl    = document.getElementById('submissionsEmpty');
    const listEl     = document.getElementById('submissionsList');
    const statsEl    = document.getElementById('submissionStats');
    const searchEl   = document.getElementById('subSearch');
    const statusSel  = document.getElementById('subStatusFilter');
    const langSel    = document.getElementById('subLangFilter');

    let _allSubs = [];

    // ── Helpers ───────────────────────────────────────────────────────────────
    function _esc(s) {
        const d = document.createElement('div');
        d.textContent = String(s || '');
        return d.innerHTML;
    }

    function _statusBadge(s) {
        if (s.review_status) {
            const map = {
                pending_review: { cls: 'badge-warning', label: '⏳ Pending Review' },
                approved:       { cls: 'badge-success', label: '✅ Approved' },
                rejected:       { cls: 'badge-danger',  label: '❌ Needs Work' },
            };
            const info = map[s.review_status] || { cls: '', label: _esc(s.review_status) };
            return `<span class="badge ${info.cls}">${info.label}</span>`;
        }
        
        const map = {
            accepted:      { cls: 'badge-success', label: '✅ Accepted (No Review)' },
            wrong_answer:  { cls: 'badge-danger',  label: '❌ Wrong Answer' },
            runtime_error: { cls: 'badge-warning', label: '⚠️ Runtime Error' },
            compile_error: { cls: 'badge-danger',  label: '🔴 Compile Error' },
        };
        const info = map[(s.status || '').toLowerCase()] || { cls: '', label: _esc(s.status || 'Unknown') };
        return `<span class="badge ${info.cls}">${info.label}</span>`;
    }

    function _langIcon(lang) {
        const map = { python: '🐍', javascript: '📜', java: '☕', cpp: '⚙️', c: '⚙️' };
        return (map[(lang || '').toLowerCase()] || '💻') + ' ' + _esc(lang || '');
    }

    function _timeAgo(iso) {
        if (!iso) return '';
        const diff = Date.now() - new Date(iso).getTime();
        const mins  = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days  = Math.floor(diff / 86400000);
        if (mins  < 2)  return 'just now';
        if (hours < 1)  return `${mins}m ago`;
        if (days  < 1)  return `${hours}h ago`;
        if (days  < 30) return `${days}d ago`;
        return new Date(iso).toLocaleDateString('en-US');
    }

    function _buildCard(s) {
        const aiScore = s.ai_score ?? s.ai_analysis?.quality_score ?? null;
        const scoreHtml = aiScore !== null
            ? `<span style="background:rgba(29,78,216,0.10);color:#1D4ED8;padding:0.2rem 0.6rem;border-radius:8px;font-size:0.8rem;font-weight:600">AI Score: ${aiScore}/100</span>`
            : '';

        const submittedBy = s.username ? `<span>👤 ${_esc(s.username)}</span>` : '';

        return `
        <div class="card submission-card"
             data-id="${s.id}"
             data-status="${(s.status || '').toLowerCase()}"
             data-lang="${(s.language || '').toLowerCase()}"
             data-title="${_esc(s.challenge_name || '').toLowerCase()}"
             style="padding:1.25rem 1.5rem">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.85rem">
                <div>
                    <h3 style="margin:0 0 0.35rem;font-size:1rem">${_esc(s.challenge_name || 'Unnamed Challenge')}</h3>
                    <div style="display:flex;gap:1rem;font-size:0.85rem;color:var(--color-gray-600);flex-wrap:wrap">
                        ${submittedBy}
                        <span>${_langIcon(s.language)}</span>
                        ${s.execution_time_ms ? `<span>⏱ ${s.execution_time_ms}ms</span>` : ''}
                        ${s.memory_used    ? `<span>💾 ${s.memory_used} KB</span>`   : ''}
                    </div>
                </div>
                ${_statusBadge(s)}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem">
                <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
                    <span style="color:var(--color-gray-500);font-size:0.8rem">${_timeAgo(s.submitted_at)}</span>
                    ${scoreHtml}
                </div>
                <div style="display:flex;gap:0.5rem">
                    <button class="btn btn-outline btn-sm" onclick="viewCode(${s.id})">View Code</button>
                    ${s.status !== 'accepted' ? `<a href="./editor.html" class="btn btn-primary btn-sm">Try Again</a>` : ''}
                </div>
            </div>
        </div>`;
    }

    function _renderStats(subs) {
        if (!statsEl) return;
        const total    = subs.length;
        const accepted = subs.filter(s => s.status === 'accepted').length;
        const rate     = total ? Math.round((accepted / total) * 100) : 0;
        const langs    = [...new Set(subs.map(s => s.language).filter(Boolean))].length;

        statsEl.innerHTML = [
            { label: 'Total',        value: total,         color: '#1D4ED8' },
            { label: 'Accepted',     value: accepted,      color: '#10b981' },
            { label: 'Accept Rate',  value: rate + '%',    color: '#f59e0b' },
            { label: 'Languages',    value: langs,         color: '#3b82f6' },
        ].map(s => `
            <div class="card" style="padding:1rem;text-align:center;border-radius:14px">
                <div style="font-size:1.6rem;font-weight:700;color:${s.color}">${s.value}</div>
                <div style="font-size:0.8rem;color:var(--color-gray-500);margin-top:0.25rem">${s.label}</div>
            </div>
        `).join('');
    }

    function _applyFilters() {
        const q      = (searchEl?.value  || '').toLowerCase();
        const status = (statusSel?.value || '').toLowerCase();
        const lang   = (langSel?.value   || '').toLowerCase();

        const filtered = _allSubs.filter(s => {
            if (q      && !(s.challenge_name || '').toLowerCase().includes(q)) return false;
            if (status && s.status   !== status) return false;
            if (lang   && (s.language || '').toLowerCase() !== lang) return false;
            return true;
        });

        if (!listEl) return;
        if (!filtered.length) {
            listEl.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--color-gray-500)">No submissions match your filters.</div>`;
        } else {
            listEl.innerHTML = filtered.map(_buildCard).join('');
        }
    }

    // ── Load from API ─────────────────────────────────────────────────────────
    try {
        const isAdminOrInstructor = userData && ['admin', 'instructor'].includes(userData.role);
        const queryUser = isAdminOrInstructor ? null : username;
        
        const res  = await window.API.submissions.list(queryUser);
        _allSubs   = res.submissions || [];

        if (loadingEl) loadingEl.style.display = 'none';

        if (!_allSubs.length) {
            if (emptyEl) emptyEl.style.display = 'block';
            return;
        }

        _renderStats(_allSubs);
        _applyFilters();

        // Wire filter events
        searchEl?.addEventListener('input',  _applyFilters);
        statusSel?.addEventListener('change', _applyFilters);
        langSel?.addEventListener('change',   _applyFilters);

    } catch (e) {
        console.warn('Submissions API offline', e);
        if (loadingEl) loadingEl.style.display = 'none';
        if (emptyEl) {
            emptyEl.style.display = 'block';
            emptyEl.querySelector('p').textContent = 'Backend offline — start the server to see submissions.';
        }
    }
});

// ── Code View Modal ───────────────────────────────────────────────────────────
let _currentReviewId = null;

async function viewCode(id) {
    const modal    = document.getElementById('codeModal');
    const codeEl   = document.getElementById('modalCode');
    const titleEl  = document.getElementById('modalTitle');
    const outCont  = document.getElementById('modalOutputContainer');
    const outEl    = document.getElementById('modalOutput');
    const revPanel = document.getElementById('modalReviewPanel');
    const revNotes = document.getElementById('modalReviewNotes');
    
    if (!modal || !codeEl) return;

    codeEl.textContent = 'Loading...';
    titleEl.textContent = `Submission #${id}`;
    if (outCont) outCont.style.display = 'none';
    if (revPanel) revPanel.style.display = 'none';
    if (revNotes) revNotes.value = '';
    
    _currentReviewId = id;
    modal.style.display = 'flex';

    try {
        const res = await window.API.submissions.get(id);
        const s   = res.submission || res;
        if (titleEl) titleEl.textContent = `#${id} — ${s.challenge_name || 'Submission'} (by @${s.username})`;
        codeEl.textContent = s.code || '(no code stored)';

        // Show output if exists
        if (s.output && outCont && outEl) {
            outCont.style.display = 'flex';
            outEl.textContent = s.output;
        }

        // Show teacher review panel if user is teacher/admin and submission is pending
        const userData = JSON.parse(
            localStorage.getItem('smartcode_user') ||
            sessionStorage.getItem('smartcode_user') || 'null'
        );
        if (userData && ['admin', 'instructor'].includes(userData.role) && s.review_status === 'pending_review') {
            if (revPanel) {
                revPanel.style.display = 'flex';
                // Adjust modal width to accommodate side panel
                modal.firstElementChild.style.width = 'min(95vw, 1000px)';
            }
        } else if (revPanel) {
            // Reset modal width
            modal.firstElementChild.style.width = 'min(90vw, 700px)';
            
            // If already reviewed, just show the notes instead of review UI
            if (s.reviewer_notes) {
                outCont.style.display = 'flex'; // repurpose the output box or add a notes box, actually append to output
                outEl.textContent += `\n\n--- TEACHER FEEDBACK ---\n${s.reviewer_notes}`;
            }
        }

    } catch (e) {
        codeEl.textContent = 'Could not load code — server offline.';
    }
}

window.submitReview = async function(action) {
    if (!_currentReviewId) return;
    
    const userData = JSON.parse(
        localStorage.getItem('smartcode_user') ||
        sessionStorage.getItem('smartcode_user') || 'null'
    );
    
    if (!userData || !userData.username) {
        alert("Please login first.");
        return;
    }

    const notes = document.getElementById('modalReviewNotes')?.value || "";
    
    try {
        await window.API.submissions.review(_currentReviewId, userData.username, action, notes);
        if (window.Toast) {
            window.Toast.success(action === 'approve' ? 'Approved!' : 'Rejected!', `Submission ${action}d successfully.`);
        } else {
            alert(`Submission ${action}d successfully.`);
        }
        closeCodeModal();
        setTimeout(() => window.location.reload(), 1000); // Reload to see changes
    } catch (e) {
        if (window.Toast) {
            window.Toast.error("Error", e.message || "Failed to submit review");
        } else {
            alert(e.message || "Failed to submit review");
        }
    }
};

function closeCodeModal() {
    const modal = document.getElementById('codeModal');
    if (modal) modal.style.display = 'none';
}

// Close modal on backdrop click
document.addEventListener('click', (e) => {
    const modal = document.getElementById('codeModal');
    if (modal && e.target === modal) modal.style.display = 'none';
});

// ── Logout ────────────────────────────────────────────────────────────────────
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    }
}
