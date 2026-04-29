/* ═══════════════════════════════════════════════════════════════════════
   paper.chat — Frontend Logic
   ═══════════════════════════════════════════════════════════════════════ */

// ── DOM references ──────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);

const landing        = $("landing");
const chatContainer  = $("chatContainer");
const chatMessages   = $("chatMessages");
const chatInput      = $("chatInput");
const chatTitle      = $("chatTitle");
const activeDoc      = $("activeDoc");
const activeDocName  = $("activeDocName");
const fileInput      = $("fileInput");
const uploadZone     = $("uploadZone");
const fileSelected   = $("fileSelected");
const fileNameEl     = $("fileName");
const arxivInput     = $("arxivInput");
const arxivResults   = $("arxivResults");
const loadingOverlay = $("loadingOverlay");
const loadingText    = $("loadingText");

// ── State ───────────────────────────────────────────────────────────────
let messages = [];

// ── Init ─────────────────────────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", checkStatus);

// ── Helpers ──────────────────────────────────────────────────────────────
function showLoading(text) {
    loadingText.textContent = text || "Processing...";
    loadingOverlay.style.display = "flex";
}

function hideLoading() {
    loadingOverlay.style.display = "none";
}

function showChat(sourceName) {
    landing.style.display = "none";
    chatContainer.style.display = "flex";
    chatTitle.textContent = "💬 " + sourceName;
    activeDoc.style.display = "block";
    activeDocName.textContent = sourceName;
    messages = [];
    chatMessages.innerHTML = "";
    chatInput.focus();
}

function showLanding() {
    landing.style.display = "flex";
    chatContainer.style.display = "none";
    activeDoc.style.display = "none";
    messages = [];
    chatMessages.innerHTML = "";
}

async function checkStatus() {
    try {
        const res = await fetch("/api/status");
        const data = await res.json();
        if (data.loaded) {
            showChat(data.source_name);
        } else {
            showLanding();
        }
    } catch (e) {
        showLanding();
    }
}

// ── PDF Upload ───────────────────────────────────────────────────────────
fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (file) {
        fileNameEl.textContent = file.name;
        fileSelected.style.display = "flex";
    }
});

// Drag and drop
uploadZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadZone.classList.add("drag-over");
});
uploadZone.addEventListener("dragleave", () => uploadZone.classList.remove("drag-over"));
uploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadZone.classList.remove("drag-over");
    const file = e.dataTransfer.files[0];
    const allowed = [".pdf", ".txt", ".md", ".csv"];
    const ext = file ? "." + file.name.split(".").pop().toLowerCase() : "";
    if (file && allowed.includes(ext)) {
        fileInput.files = e.dataTransfer.files;
        fileNameEl.textContent = file.name;
        fileSelected.style.display = "flex";
    }
});

async function uploadFile() {
    const file = fileInput.files[0];
    if (!file) return;

    showLoading("Embedding document...");
    const form = new FormData();
    form.append("file", file);

    try {
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const data = await res.json();
        hideLoading();
        if (data.ok) {
            showChat(data.source_name);
            fileSelected.style.display = "none";
            fileInput.value = "";
        } else {
            alert("Error: " + data.error);
        }
    } catch (e) {
        hideLoading();
        alert("Upload failed: " + e.message);
    }
}

// ── ArXiv Search ─────────────────────────────────────────────────────────
async function searchArxiv() {
    const query = arxivInput.value.trim();
    if (!query) return;

    arxivResults.innerHTML = '<p style="color:var(--text-muted);font-size:0.8rem;">Searching...</p>';

    try {
        const res = await fetch("/api/arxiv/search?q=" + encodeURIComponent(query));
        const data = await res.json();

        if (!data.ok) {
            arxivResults.innerHTML = '<p style="color:var(--danger);font-size:0.8rem;">' + data.error + '</p>';
            return;
        }

        if (data.results.length === 0) {
            arxivResults.innerHTML = '<p style="color:var(--text-muted);font-size:0.8rem;">No papers found.</p>';
            return;
        }

        arxivResults.innerHTML = data.results.map((r) => `
            <div class="arxiv-card" id="card-${r.id}">
                <div class="arxiv-card-title">${escapeHtml(r.title)}</div>
                <div class="arxiv-card-meta">📅 ${r.date} · ${escapeHtml(r.authors)}</div>
                <div class="arxiv-card-summary">${escapeHtml(r.summary)}</div>
                <div class="arxiv-card-actions">
                    <button class="btn btn-primary btn-sm" onclick="loadArxiv('${r.id}', '${escapeAttr(r.title)}')">Load paper →</button>
                    <button class="btn-ghost" onclick="toggleExpand('card-${r.id}')">Details</button>
                </div>
            </div>
        `).join("");
    } catch (e) {
        arxivResults.innerHTML = '<p style="color:var(--danger);font-size:0.8rem;">Search failed.</p>';
    }
}

function toggleExpand(cardId) {
    document.getElementById(cardId).classList.toggle("expanded");
}

async function loadArxiv(arxivId, title) {
    showLoading("Downloading & embedding paper...");
    try {
        const res = await fetch("/api/arxiv/load", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ arxiv_id: arxivId, title: title }),
        });
        const data = await res.json();
        hideLoading();
        if (data.ok) {
            showChat(data.source_name);
            arxivResults.innerHTML = "";
            arxivInput.value = "";
        } else {
            alert("Error: " + data.error);
        }
    } catch (e) {
        hideLoading();
        alert("Load failed: " + e.message);
    }
}

// ── Chat ─────────────────────────────────────────────────────────────────
async function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    // Add user message
    appendMessage("user", text);
    chatInput.value = "";
    chatInput.disabled = true;
    $("btnSend").disabled = true;

    // Typing indicator
    const typingEl = document.createElement("div");
    typingEl.className = "typing-indicator";
    typingEl.id = "typingIndicator";
    typingEl.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    chatMessages.appendChild(typingEl);
    scrollToBottom();

    try {
        const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: text }),
        });
        const data = await res.json();

        // Remove typing indicator
        typingEl.remove();

        if (data.ok) {
            appendMessage("assistant", data.answer, data.elapsed, data.chunks);
        } else {
            appendMessage("assistant", "⚠️ Error: " + data.error);
        }
    } catch (e) {
        typingEl.remove();
        appendMessage("assistant", "⚠️ Request failed: " + e.message);
    }

    chatInput.disabled = false;
    $("btnSend").disabled = false;
    chatInput.focus();
}

function appendMessage(role, content, elapsed, chunks) {
    const div = document.createElement("div");
    div.className = "message message-" + role;
    
    let html = '<div class="message-body">' + formatMessageContent(content) + '</div>';

    if (elapsed != null) {
        html += '<div class="message-meta">⏱ ' + elapsed + 's</div>';
    }

    if (chunks && chunks.length > 0) {
        const chunksId = "chunks-" + Date.now();
        html += '<span class="chunks-toggle" onclick="document.getElementById(\'' + chunksId + '\').classList.toggle(\'open\')">📚 View source chunks</span>';
        html += '<div class="chunks-content" id="' + chunksId + '">';
        chunks.forEach((c, i) => {
            html += '<div class="chunk-item"><div class="chunk-label">Chunk ' + (i + 1) + '</div>' + escapeHtml(c) + '</div>';
        });
        html += '</div>';
    }

    div.innerHTML = html;
    chatMessages.appendChild(div);
    scrollToBottom();
    messages.push({ role, content });
}

function formatMessageContent(text) {
    // Basic markdown-like formatting
    return escapeHtml(text)
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
}

function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ── Clear document ───────────────────────────────────────────────────────
async function clearDocument() {
    try {
        await fetch("/api/clear", { method: "POST" });
        showLanding();
    } catch (e) {
        alert("Failed to clear: " + e.message);
    }
}

// ── Utilities ────────────────────────────────────────────────────────────
function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

function escapeAttr(str) {
    return str.replace(/'/g, "\\'").replace(/"/g, '\\"');
}
