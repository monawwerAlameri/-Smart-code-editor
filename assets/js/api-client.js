/**
 * KODEX Studio — API Client  (v2 — Smart Editor Update)
 * =====================================================
 * Central module that connects every page to the Flask backend.
 * All fetch calls go through these helpers so the base URL is changed in ONE place.
 *
 * CHANGES:
 *  - Added  API.completions(code, line, column)  → /api/completions  (Jedi)
 *  - Added  API.lint(code)                        → /api/lint         (Ruff)
 *  - Both are used by editor.js for real-time smart features
 */

const API = (() => {
    // ── Configuration ──────────────────────────────────────────────────────────
    const BASE_URL = "/api";

    // ── Internal fetch wrapper ─────────────────────────────────────────────────
    async function _request(method, path, body = null) {
        const url = `${BASE_URL}${path}`;
        const opts = {
            method,
            headers: { "Content-Type": "application/json" },
        };
        if (body) opts.body = JSON.stringify(body);

        try {
            const response = await fetch(url, opts);
            const data = await response.json();

            if (!response.ok) {
                console.error(`API Error [${method} ${path}]:`, data);
                throw new Error(data.message || `HTTP ${response.status}`);
            }
            return data;
        } catch (err) {
            console.error(`Network or Parsing Error [${method} ${path}]:`, err);
            throw err;
        }
    }

    const get   = (path)        => _request("GET",   path);
    const post  = (path, body)  => _request("POST",  path, body);
    const put   = (path, body)  => _request("PUT",   path, body);
    const patch = (path)        => _request("PATCH", path);

    // ── Auth ───────────────────────────────────────────────────────────────────
    const auth = {
        login:    (email, password)               => post("/auth/login",    { email, password }),
        register: (name, username, email, password) =>
            post("/auth/register", { name, username, email, password }),
        registerWithRole: (name, username, email, password, role) =>
            post("/auth/register", { name, username, email, password, role }),
        forgotPassword: (email) => post("/auth/forgot-password", { email }),
    };

    // ── Account deletion ────────────────────────────────────────────────────────
    const deleteAccount = (username) => _request("DELETE", "/profile/delete", { username });

    // ── AI ─────────────────────────────────────────────────────────────────────
    const ai = {
        analyze:    (code, language)  => post("/ai/analyze",   { code, language }),
        similarity: (code1, code2)    => post("/ai/similarity", { code1, code2 }),
        codesearch: (code, top_k = 3) => post("/ai/codesearch", { code, top_k }),
        csStatus:   ()                => get("/ai/codesearch/status"),
    };

    // ── Smart Editor: Completions (Jedi) ──────────────────────────────────────
    /**
     * Get context-aware Python completions from the Jedi backend.
     * @param {string} code    — full editor source
     * @param {number} line    — cursor line   (0-based, CodeMirror convention)
     * @param {number} column  — cursor column (0-based, CodeMirror convention)
     * @returns Promise<{ completions: Array<{name,type,complete,doc}> }>
     */
    const completions = (code, line, column) =>
        post("/completions", { code, line, column });

    // ── Smart Editor: Linting (Ruff) ──────────────────────────────────────────
    /**
     * Lint Python code using Ruff on the server.
     * @param {string} code  — full Python source to lint
     * @returns Promise<{ issues: Array<{row,col,endRow,endCol,severity,message,code}>, total, engine }>
     */
    const lint = (code) => post("/lint", { code });

    // ── Code Execution ─────────────────────────────────────────────────────────
    const execute = (code, language, stdin = "") =>
        post("/execute", { code, language, stdin });

    // ── Challenges ─────────────────────────────────────────────────────────────
    const challenges = {
        list: (filters = {}) => {
            const qs = new URLSearchParams(filters).toString();
            return get(`/challenges${qs ? "?" + qs : ""}`);
        },
        get:    (id)   => get(`/challenges/${id}`),
        create: (data) => post("/challenges", data),
    };

    // ── Submissions ────────────────────────────────────────────────────────────
    const submissions = {
        create: (username, code, language, challenge_id, challenge_name, stdin = "", output = "") =>
            post("/submissions", { username, code, language, challenge_id, challenge_name, stdin, output }),
        submitChallenge: (username, challenge_id, code, language, output) =>
            post("/submissions/submit-challenge", { username, challenge_id, code, language, output }),
        review: (submission_id, reviewer_username, action, notes = "") =>
            post(`/submissions/${submission_id}/review`, { reviewer_username, action, notes }),
        list: (user) => get(`/submissions${user ? "?user=" + user : ""}`),
        get:  (id)   => get(`/submissions/${id}`),
    };

    // ── Certificates ──────────────────────────────────────────────────────────
    const certificates = {
        list:    ()     => get("/certificates"),
        getUser: (user) => get(`/certificates?user=${user}`),
    };

    // ── Challenge Progress ────────────────────────────────────────────────────
    const challengeProgress = (user) => get(`/challenges/progress?user=${user}`);

    // ── Courses ────────────────────────────────────────────────────────────────
    const courses = {
        list: (filters = {}) => {
            const qs = new URLSearchParams(filters).toString();
            return get(`/courses${qs ? "?" + qs : ""}`);
        },
        get:    (id)   => get(`/courses/${id}`),
        create: (data) => post("/courses", data),
    };

    // ── Dashboard ──────────────────────────────────────────────────────────────
    const dashboard = (user) => get(`/dashboard${user ? "?user=" + user : ""}`);

    // ── Leaderboard ────────────────────────────────────────────────────────────
    const leaderboard = () => get("/leaderboard");

    // ── Notifications ──────────────────────────────────────────────────────────
    const notifications = {
        list:     (user) => get(`/notifications${user ? "?user=" + user : ""}`),
        markRead: (id)   => patch(`/notifications/${id}/read`),
        create:   (data) => post("/notifications", data),
    };

    // ── Progress ────────────────────────────────────────────────────────────────
    const progress = {
        markComplete: (username, lesson_id) => post("/progress", { username, lesson_id }),
        get:          (user, course_id)      => get(`/progress?user=${user}${course_id ? "&course_id=" + course_id : ""}`),
    };

    // ── Enroll ──────────────────────────────────────────────────────────────────
    const enroll = (course_id, username) => post(`/courses/${course_id}/enroll`, { username });

    // ── Profile ────────────────────────────────────────────────────────────────
    const profile = {
        get:    (user) => get(`/profile${user ? "?user=" + user : ""}`),
        update: (data) => put("/profile", data),
    };

    // ── Health ─────────────────────────────────────────────────────────────────
    const health = () => get("/health");

    // ── Lessons ────────────────────────────────────────────────────────────────
    const lessons = {
        get:    (id, user) => get(`/lessons/${id}${user ? "?user=" + user : ""}`),
        create: (module_id, data) => post(`/modules/${module_id}/lessons`, data),
    };

    // ── Modules ────────────────────────────────────────────────────────────────
    const modules = {
        create: (course_id, data) => post(`/courses/${course_id}/modules`, data),
    };

    // ── Contact ────────────────────────────────────────────────────────────────
    const contact = {
        send: (data) => post("/contact", data),
        list: ()     => get("/contact"),
    };

    // ── Users (admin) ──────────────────────────────────────────────────────────
    const users = {
        list: () => get("/users"),
    };

    // ── Public API ─────────────────────────────────────────────────────────────
    return {
        BASE_URL,
        auth,
        ai,
        completions,
        lint,
        execute,
        challenges,
        submissions,
        certificates,
        challengeProgress,
        courses,
        dashboard,
        leaderboard,
        notifications,
        progress,
        enroll,
        profile,
        contact,
        lessons,
        modules,
        health,
        users,
        deleteAccount,
    };
})();

// Make globally available
window.API = API;

// ─── Connectivity indicator (shown in console) ─────────────────────────────
(async () => {
    try {
        const res = await API.health();
        const jedi = res.jedi === "available" ? "✅" : "⚠️ (pip install jedi)";
        const ruff = res.ruff === "available" ? "✅" : "⚠️ (pip install ruff)";
        console.log(
            `%c✅ KODEX Studio API connected — ${res.message}\n` +
            `   Jedi completions: ${jedi}\n` +
            `   Ruff linting:     ${ruff}`,
            "color:#10b981;font-weight:bold;"
        );
    } catch {
        console.warn(
            "%c⚠️ KODEX Studio API offline. Start the server:\n   python app.py",
            "color:#f59e0b;font-weight:bold;"
        );
    }
})();




