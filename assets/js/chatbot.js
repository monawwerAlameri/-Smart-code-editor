/**
 * AI Chatbot Assistant — Connected to local Gemma model via llama.cpp
 * Features: Write code, fix errors, explain concepts
 */

(function() {
    'use strict';

    var chatOpen = false;
    var chatMode = 'teacher';
    var chatLang = 'en';

    // ── Inject HTML ──────────────────────────────────────────────────────────
    function injectChatbotHTML() {
        // Dynamically inject chatbot.css if not present
        if (!document.querySelector('link[href*="chatbot.css"]')) {
            var cssLink = document.createElement('link');
            cssLink.rel = 'stylesheet';
            cssLink.href = '../assets/css/chatbot.css';
            document.head.appendChild(cssLink);
        }

        // Toggle button
        var toggleBtn = document.createElement('button');
        var aiIconObj = '<img src="/assets/images/bot.png" alt="AI Bot" style="width: 100%; height: 100%; object-fit: cover; transform: scale(1.15); border-radius: 50%;">';
        toggleBtn.className = 'chatbot-toggle';
        toggleBtn.id = 'chatbotToggle';
        toggleBtn.setAttribute('aria-label', 'Open AI Assistant');
        var toggleAiIconObj = '<img src="/assets/images/bot.png" alt="AI Bot" style="width: 52px; height: 52px; object-fit: cover; transform: scale(1.15); border-radius: 50%;">';
        toggleBtn.innerHTML = toggleAiIconObj;
        document.body.appendChild(toggleBtn);

        // Chat window
        var chatWindow = document.createElement('div');
        chatWindow.className = 'chatbot-window';
        chatWindow.id = 'chatbotWindow';
        chatWindow.innerHTML =
            '<div class="chatbot-header">' +
                '<div class="chatbot-avatar">' + aiIconObj + '</div>' +
                '<div class="chatbot-header-info">' +
                    '<h3>AI Teacher Assistant</h3>' +
                    '<span><span class="chatbot-status-dot" id="chatbotStatusDot"></span><span id="chatbotStatusLabel">Checking...</span></span>' +
                '</div>' +
                '<div class="chatbot-header-actions">' +
                    '<button class="chatbot-mode-btn active" id="chatModeTeacher" title="Teacher Mode" data-testid="btn-mode-teacher">🎓</button>' +
                    '<button class="chatbot-mode-btn" id="chatModeDirect" title="Direct Mode" data-testid="btn-mode-direct">⚡</button>' +
                    '<button class="chatbot-lang-btn" id="chatLangToggle" title="Toggle Arabic/English" data-testid="btn-lang-toggle">EN</button>' +
                '</div>' +
                '<button class="chatbot-close-btn" id="chatbotCloseBtn">✕</button>' +
            '</div>' +
            '<div class="chatbot-messages" id="chatbotMessages">' +
                '<div class="chat-welcome">' +
                    '<div class="chat-welcome-icon" style="color: #0EA5E9;">' + aiIconObj + '</div>' +
                    '<h4>AI Teacher Assistant · مساعد المعلم</h4>' +
                    '<p>I can help you write code, fix errors, and explain concepts!<br>أقدر أساعدك تكتب كود، تصلح أخطاء، وأشرح لك المفاهيم!</p>' +
                    '<div class="chat-quick-btns">' +
                        '<button class="chat-quick-btn" data-msg="Write a Python function to sort a list" data-testid="quick-write">📝 Write Code</button>' +
                        '<button class="chat-quick-btn" data-msg="Fix the errors in my code" data-testid="quick-fix">🔧 Fix My Code</button>' +
                        '<button class="chat-quick-btn" data-msg="Explain how loops work in Python" data-testid="quick-explain">💡 Explain</button>' +
                        '<button class="chat-quick-btn" data-msg="اشرح لي كيف تعمل الحلقات في بايثون" data-testid="quick-arabic">🇸🇦 اشرح بالعربي</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="chatbot-input-area">' +
                '<textarea class="chatbot-input" id="chatbotInput" placeholder="Ask anything... اكتب سؤالك..." rows="1" data-testid="input-chat"></textarea>' +
                '<button class="chatbot-send-btn" id="chatbotSendBtn" data-testid="btn-send-chat">' +
                    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>' +
                '</button>' +
            '</div>';
        document.body.appendChild(chatWindow);

        // Event listeners
        toggleBtn.addEventListener('click', toggleChat);
        document.getElementById('chatbotCloseBtn').addEventListener('click', toggleChat);
        document.getElementById('chatbotSendBtn').addEventListener('click', sendMessage);

        var input = document.getElementById('chatbotInput');
        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });

        // Auto-resize textarea
        input.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 80) + 'px';
        });

        // Quick action buttons
        var quickBtns = chatWindow.querySelectorAll('.chat-quick-btn');
        quickBtns.forEach(function(btn) {
            btn.addEventListener('click', function() {
                var msg = this.getAttribute('data-msg');
                document.getElementById('chatbotInput').value = msg;
                sendMessage();
            });
        });

        var modeTeacher = document.getElementById('chatModeTeacher');
        var modeDirect = document.getElementById('chatModeDirect');
        var langToggle = document.getElementById('chatLangToggle');

        if (modeTeacher) modeTeacher.addEventListener('click', function() {
            modeTeacher.classList.add('active');
            modeDirect.classList.remove('active');
            chatMode = 'teacher';
        });
        if (modeDirect) modeDirect.addEventListener('click', function() {
            modeDirect.classList.add('active');
            modeTeacher.classList.remove('active');
            chatMode = 'direct';
        });
        if (langToggle) langToggle.addEventListener('click', function() {
            chatLang = chatLang === 'en' ? 'ar' : 'en';
            langToggle.textContent = chatLang === 'en' ? 'EN' : 'AR';
            langToggle.title = chatLang === 'en' ? 'Switch to Arabic' : 'Switch to English';
            var inp = document.getElementById('chatbotInput');
            if (inp) {
                inp.placeholder = chatLang === 'en' ? 'Ask anything... اكتب سؤالك...' : 'اكتب سؤالك... Ask anything...';
                inp.dir = chatLang === 'ar' ? 'rtl' : 'ltr';
            }
        });

        checkAIStatus();
    }

    function toggleChat() {
        chatOpen = !chatOpen;
        var win = document.getElementById('chatbotWindow');
        var btn = document.getElementById('chatbotToggle');
        if (chatOpen) {
            win.classList.add('open');
            btn.classList.add('active');
            btn.innerHTML =
                '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor" width="24" height="24">' +
                    '<path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>' +
                '</svg>';
            document.getElementById('chatbotInput').focus();
            checkAIStatus();
        } else {
            win.classList.remove('open');
            btn.classList.remove('active');
            var toggleAiIconObj = '<img src="/assets/images/bot.png" alt="AI Bot" style="width: 52px; height: 52px; object-fit: cover; transform: scale(1.15); border-radius: 50%;">';
            btn.innerHTML = toggleAiIconObj;
        }
    }

    function checkAIStatus() {
        var dot = document.getElementById('chatbotStatusDot');
        var label = document.getElementById('chatbotStatusLabel');
        if (!dot || !label) return;

        // Direct fetch to /api/health — no wrapper needed
        fetch('/api/health', { method: 'GET' })
            .then(function(r) { return r.json(); })
            .then(function(data) {
                var isOnline = data && data.ollama === 'online';
                dot.className = 'chatbot-status-dot' + (isOnline ? '' : ' offline');
                label.textContent = isOnline ? 'Online — Gemma AI' : 'Offline';
            })
            .catch(function() {
                dot.className = 'chatbot-status-dot offline';
                label.textContent = 'Offline';
            });
    }

    function sendMessage() {
        var input = document.getElementById('chatbotInput');
        var message = input.value.trim();
        if (!message) return;

        input.value = '';
        input.style.height = 'auto';

        // Remove welcome screen if present
        var welcome = document.querySelector('.chat-welcome');
        if (welcome) welcome.remove();

        // Add user message
        appendMessage('user', message);

        // Show typing indicator
        showTyping();

        // Get code context from the editor if available
        var codeContext = '';
        if (window.editor && typeof window.editor.getValue === 'function') {
            codeContext = window.editor.getValue().trim();
        }

        fetch('/api/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: message, code_context: codeContext, mode: chatMode, lang: chatLang })
        })
        .then(function(r) { return r.json(); })
        .then(function(data) {
            hideTyping();
            var reply = (data && data.reply) || 'Could not get a response.';
            appendMessage('bot', reply);
        })
        .catch(function(err) {
            hideTyping();
            appendMessage('bot', '⚠️ Could not connect to AI server. Please check if llama-server is running.');
        });
    }

    function appendMessage(role, text) {
        var container = document.getElementById('chatbotMessages');
        var div = document.createElement('div');
        div.className = 'chat-msg ' + role;

        var aiIconObj = '<img src="/assets/images/bot.png" alt="AI" style="width: 100%; height: 100%; object-fit: cover; transform: scale(1.35) translateY(2px); border-radius: 50%;">';
        var avatarHtml = role === 'bot' ? aiIconObj : '👤';
        var formattedText = role === 'bot' ? formatBotMessage(text) : escapeHtmlChat(text);

        div.innerHTML =
            '<div class="chat-msg-avatar">' + avatarHtml + '</div>' +
            '<div class="chat-msg-bubble">' + formattedText + '</div>';

        container.appendChild(div);
        container.scrollTop = container.scrollHeight;

        // Add copy buttons to code blocks
        if (role === 'bot') {
            var codeBlocks = div.querySelectorAll('pre');
            codeBlocks.forEach(function(pre) {
                var copyDiv = document.createElement('div');
                copyDiv.className = 'chat-code-copy';
                var copyBtn = document.createElement('button');
                copyBtn.textContent = '📋 Copy Code';
                copyBtn.addEventListener('click', function() {
                    var codeText = pre.innerText;
                    var successCallback = function() {
                        copyBtn.textContent = '✅ Copied!';
                        setTimeout(function() { copyBtn.textContent = '📋 Copy Code'; }, 2000);
                    };
                    
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(codeText).then(successCallback);
                    } else {
                        // Fallback for non-HTTPS environments
                        var textArea = document.createElement("textarea");
                        textArea.value = codeText;
                        textArea.style.position = "fixed";
                        document.body.appendChild(textArea);
                        textArea.focus();
                        textArea.select();
                        try {
                            document.execCommand('copy');
                            successCallback();
                        } catch (err) {
                            console.error('Fallback copy failed', err);
                        }
                        document.body.removeChild(textArea);
                    }
                });
                copyDiv.appendChild(copyBtn);
                pre.parentNode.insertBefore(copyDiv, pre.nextSibling);
            });
        }
    }

    function showTyping() {
        var container = document.getElementById('chatbotMessages');
        var typing = document.createElement('div');
        typing.className = 'chat-msg bot';
        typing.id = 'chatTyping';
        var aiIconObj = '<img src="/assets/images/bot.png" alt="AI" style="width: 100%; height: 100%; object-fit: cover; transform: scale(1.35) translateY(2px); border-radius: 50%;">';
        typing.innerHTML =
            '<div class="chat-msg-avatar" style="overflow: hidden; padding: 0;">' + aiIconObj + '</div>' +
            '<div class="chat-msg-bubble">' +
                '<div class="chat-typing">' +
                    '<div class="chat-typing-dot"></div>' +
                    '<div class="chat-typing-dot"></div>' +
                    '<div class="chat-typing-dot"></div>' +
                '</div>' +
            '</div>';
        container.appendChild(typing);
        container.scrollTop = container.scrollHeight;

        var sendBtn = document.getElementById('chatbotSendBtn');
        if (sendBtn) sendBtn.disabled = true;
    }

    function hideTyping() {
        var typing = document.getElementById('chatTyping');
        if (typing) typing.remove();
        var sendBtn = document.getElementById('chatbotSendBtn');
        if (sendBtn) sendBtn.disabled = false;
    }

    function formatBotMessage(text) {
        text = text.replace(/```(\w*)\n?([\s\S]*?)```/g, function(_, lang, code) {
            return '<pre><code>' + escapeHtmlChat(code.trim()) + '</code></pre>';
        });
        text = text.replace(/`([^`\n]+)`/g, '<code>$1</code>');
        text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        text = text.replace(/\n/g, '<br>');
        return text;
    }

    function escapeHtmlChat(str) {
        if (typeof str !== 'string') return String(str || '');
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectChatbotHTML);
    } else {
        injectChatbotHTML();
    }
})();
