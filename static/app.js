
"use strict";

/* =====================================================
   DIGIMENTOR AI — APPLICATION CONTROLLER
   Version 1.0
===================================================== */

const CONFIG = {
    api: "/api/chat",
    health: "/api/health",
    storage: {
        settings: "digimentor_settings_v1",
        progress: "digimentor_progress_v1",
        history: "digimentor_history_v1"
    },
    maxHistory: 12,
    maxMessageLength: 3000
};

const TOPICS = [
    "Digital Marketing Basics",
    "Marketing Fundamentals",
    "SEO",
    "Social Media Marketing",
    "Content Marketing",
    "Email Marketing",
    "Google Ads",
    "Marketing Analytics"
];

const LEVELS = ["beginner", "intermediate", "advanced"];
const MODES = ["learn", "practice", "quiz"];

const MODE_DETAILS = {
    learn: {
        label: "Learn",
        title: "Your guided learning session",
        subtitle: "Understand concepts through a personal conversation.",
        starter: "Let's begin. Please introduce the first important concept in this topic. Teach me one small concept at a time, use a practical example, and ask me one question to check my understanding.",
        guidance: [
            "Learn one concept at a time.",
            "Ask questions whenever you need.",
            "Take your time to understand.",
            "Your mentor adapts to your progress."
        ]
    },
    practice: {
        label: "Practice",
        title: "Your practical learning session",
        subtitle: "Apply your knowledge to realistic marketing situations.",
        starter: "Give me my first realistic digital marketing practice task for this topic and level. Explain the business situation and what I need to do. Wait for my attempt before showing a solution.",
        guidance: [
            "Read the business scenario carefully.",
            "Try the task independently.",
            "Receive constructive feedback.",
            "Improve your practical skills."
        ]
    },
    quiz: {
        label: "Quiz",
        title: "Test your knowledge",
        subtitle: "Check your understanding with interactive questions.",
        starter: "Start a quiz on this topic at my selected level. Ask one multiple-choice question with four options, A, B, C and D. Do not reveal the answer until I respond. Ask one question at a time.",
        guidance: [
            "Read each question carefully.",
            "Choose your answer.",
            "Understand the explanation.",
            "Continue to the next question."
        ]
    }
};

const DEFAULT_SETTINGS = {
    theme: "light",
    palette: "violet",
    fontScale: 1,
    spacing: "normal",
    highContrast: false,
    reducedMotion: false,
};

const DEFAULT_PROGRESS = {
    topics: [],
    practice: 0,
    attempted: 0,
    correct: 0,
    history: []
};

/* =====================================================
   APPLICATION STATE
===================================================== */

let settings = loadStorage(CONFIG.storage.settings, DEFAULT_SETTINGS);
let progress = loadStorage(CONFIG.storage.progress, DEFAULT_PROGRESS);

let selectedTopic = TOPICS[0];
let selectedLevel = "beginner";
let selectedMode = "learn";

let conversationHistory = [];
let isSending = false;
let sessionStarted = false;
let sessionPracticeCounted = false;
let currentPage = "homePage";
let previousPage = "homePage";

/* =====================================================
   DOM HELPERS
===================================================== */

function getElement(id) {
    return document.getElementById(id);
}

function getAll(selector) {
    return Array.from(document.querySelectorAll(selector));
}

function setText(id, value) {
    const element = getElement(id);
    if (element) element.textContent = value;
}

function setValue(id, value) {
    const element = getElement(id);
    if (element) element.value = value;
}

function setVisible(id, visible) {
    const element = getElement(id);
    if (element) element.classList.toggle("hidden", !visible);
}

/* =====================================================
   SAFE LOCAL STORAGE
===================================================== */

function loadStorage(key, fallback) {
    try {
        const saved = localStorage.getItem(key);

        if (!saved) {
            return JSON.parse(JSON.stringify(fallback));
        }

        const parsed = JSON.parse(saved);

        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return JSON.parse(JSON.stringify(fallback));
        }

        return { ...JSON.parse(JSON.stringify(fallback)), ...parsed };

    } catch (error) {
        console.warn("Could not load saved preferences:", error);
        return JSON.parse(JSON.stringify(fallback));
    }
}

function saveStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.warn("Could not save application data:", error);
        showToast("Unable to save changes in this browser.");
        return false;
    }
}

function saveSettings() {
    saveStorage(CONFIG.storage.settings, settings);
}

function saveProgress() {
    saveStorage(CONFIG.storage.progress, progress);
}

const ACTIVE_SESSION_KEY = "digimentor_active_session_v1";

function saveActiveSession() {
    if (!sessionStarted || conversationHistory.length === 0) return;

    try {
        localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify({
            topic: selectedTopic,
            level: selectedLevel,
            mode: selectedMode,
            history: conversationHistory,
            sessionStarted: sessionStarted,
            sessionPracticeCounted: sessionPracticeCounted
        }));
    } catch (error) {
        console.warn("Could not save active session:", error);
    }
}

/* =====================================================
   TOAST NOTIFICATIONS
===================================================== */

function showToast(message) {
    const container = getElement("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;

    container.appendChild(toast);

    window.setTimeout(() => {
        toast.remove();
    }, 3000);
}

/* =====================================================
   APPEARANCE AND ACCESSIBILITY
===================================================== */

function applySettings() {
    const body = document.body;

    body.dataset.palette = settings.palette;

    const systemDark = window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;

    const useDark = settings.theme === "dark" ||
        (settings.theme === "system" && systemDark);

    body.classList.toggle("dark-mode", useDark);
    body.classList.toggle("high-contrast", settings.highContrast);
    body.classList.toggle("reduced-motion", settings.reducedMotion);

    document.documentElement.style.setProperty(
        "--font-scale",
        String(settings.fontScale)
    );

    const lineHeights = {
        compact: "1.45",
        normal: "1.65",
        relaxed: "1.85",
        wide: "2.05"
    };

    document.documentElement.style.setProperty(
        "--line-height",
        lineHeights[settings.spacing] || "1.65"
    );

    setValue("themeSelect", settings.theme);
    setValue("spacingSelect", settings.spacing);
const contrast = getElement("highContrast");
    const motion = getElement("reducedMotion");

    if (contrast) contrast.checked = settings.highContrast;
    if (motion) motion.checked = settings.reducedMotion;

    setText("fontSizeLabel", `${Math.round(settings.fontScale * 100)}%`);

    getAll(".palette-option").forEach(button => {
        button.classList.toggle(
            "selected",
            button.dataset.palette === settings.palette
        );
    });
}

function changeFontSize(amount) {
    const next = Math.max(
        0.85,
        Math.min(1.4, Math.round((settings.fontScale + amount) * 100) / 100)
    );

    settings.fontScale = next;
    applySettings();
    saveSettings();
}

function resetSettings() {
    settings = { ...DEFAULT_SETTINGS };
    applySettings();
    saveSettings();
    showToast("Default preferences restored.");
}

function initializeSettings() {
    const theme = getElement("themeSelect");
    const spacing = getElement("spacingSelect");
    const contrast = getElement("highContrast");
    const motion = getElement("reducedMotion");
theme?.addEventListener("change", () => {
        settings.theme = theme.value;
        applySettings();
        saveSettings();
    });

    spacing?.addEventListener("change", () => {
        settings.spacing = spacing.value;
        applySettings();
        saveSettings();
    });

    contrast?.addEventListener("change", () => {
        settings.highContrast = contrast.checked;
        applySettings();
        saveSettings();
    });

    motion?.addEventListener("change", () => {
        settings.reducedMotion = motion.checked;
        applySettings();
        saveSettings();
    });
const decreaseFont = getElement("fontDecrease") || getElement("decreaseText");
    const increaseFont = getElement("fontIncrease") || getElement("increaseText");

    decreaseFont?.addEventListener("click", () => {
        changeFontSize(-0.05);
    });

    increaseFont?.addEventListener("click", () => {
        changeFontSize(0.05);
    });

    getAll(".palette-option").forEach(button => {
        button.addEventListener("click", () => {
            const palette = button.dataset.palette;

            if (!["violet", "ocean", "forest", "rose", "sunset"].includes(palette)) {
                return;
            }

            settings.palette = palette;
            applySettings();
            saveSettings();
        });
    });

    getElement("resetSettings")?.addEventListener("click", resetSettings);

    if (window.matchMedia) {
        window.matchMedia("(prefers-color-scheme: dark)")
            .addEventListener?.("change", () => {
                if (settings.theme === "system") {
                    applySettings();
                }
            });
    }
}

/* =====================================================
   PAGE NAVIGATION
===================================================== */

function showPage(pageId) {
    const pages = [
        "homePage",
        "classroomPage",
        "learningPage",
        "settingsPage",
        "activityPage"
    ];

    if (!pages.includes(pageId)) return;

    pages.forEach(id => {
        const page = getElement(id);
        if (page) {
            page.classList.toggle("hidden", id !== pageId);
        }
    });

    currentPage = pageId;

    getAll(".nav-item").forEach(item => {
        item.classList.remove("active");
    });

    if (pageId === "homePage") {
        getElement("homeNav")?.classList.add("active");
    }

    if (pageId === "classroomPage") {
        getElement("libraryNav")?.classList.add("active");
    }

    if (pageId === "activityPage") {
        getElement("activityNav")?.classList.add("active");
    }

    if (pageId === "settingsPage") {
        getElement("openSettings")?.classList.add("active");
    }

    closeMobileMenu();
    window.scrollTo({ top: 0, behavior: "auto" });
}

function openHome() {
    showPage("homePage");
}

function openClassroom() {
    showPage("classroomPage");
    updateClassroomDetails();
}

function openSettings() {
    previousPage = currentPage;
    showPage("settingsPage");
}

function openActivity() {
    updateActivityDisplay();
    showPage("activityPage");
}

function openTopicLibrary() {
    openClassroom();
}

function closeMobileMenu() {
    getElement("sidebar")?.classList.remove("mobile-open");
}

/* =====================================================
   MOBILE NAVIGATION
===================================================== */

function initializeMobileNavigation() {
    getElement("mobileMenu")?.addEventListener("click", () => {
        getElement("sidebar")?.classList.toggle("mobile-open");
    });

    getElement("mobileHome")?.addEventListener("click", event => {
        event.preventDefault();
        openHome();
    });

    getElement("mobileSettings")?.addEventListener("click", openSettings);

    document.addEventListener("click", event => {
        const sidebar = getElement("sidebar");
        const menuButton = getElement("mobileMenu");

        if (!sidebar || !menuButton) return;

        if (
            window.innerWidth <= 650 &&
            sidebar.classList.contains("mobile-open") &&
            !sidebar.contains(event.target) &&
            !menuButton.contains(event.target)
        ) {
            closeMobileMenu();
        }
    });
}

/* =====================================================
   TOPIC SELECTION
===================================================== */

function rememberTopic(topic) {
    if (!progress.topics.includes(topic)) {
        progress.topics.push(topic);
        saveProgress();
    }
}

function selectTopic(topic) {
    if (!TOPICS.includes(topic)) return;

    selectedTopic = topic;
    updateClassroomDetails();
    openClassroom();
}

function updateClassroomDetails() {
    setText("classroomTopic", selectedTopic);
    setText("sideTopic", selectedTopic);
    setText("sessionTopic", selectedTopic);

    const descriptions = {
        "Digital Marketing Basics": "Build a strong foundation in digital marketing.",
        "Marketing Fundamentals": "Understand the principles behind successful marketing.",
        "SEO": "Learn how websites become more visible in search engines.",
        "Social Media Marketing": "Learn to build audiences and meaningful engagement.",
        "Content Marketing": "Create useful content that attracts and educates customers.",
        "Email Marketing": "Understand email campaigns and customer relationships.",
        "Google Ads": "Learn paid search advertising and campaign fundamentals.",
        "Marketing Analytics": "Understand data, performance and marketing decisions."
    };

    setText(
        "classroomDescription",
        descriptions[selectedTopic] || "Explore this digital marketing subject."
    );

    setText("sessionLevel", formatLevel(selectedLevel));
    setText("sessionMode", MODE_DETAILS[selectedMode].label);
}

function initializeTopics() {
    getAll(".topic-card").forEach(card => {
        card.addEventListener("click", () => {
            selectTopic(card.dataset.topic);
        });
    });

    getElement("changeTopic")?.addEventListener("click", openHome);
    getElement("viewAllTopics")?.addEventListener("click", openTopicLibrary);
}

/* =====================================================
   LEARNING LEVELS
===================================================== */

function formatLevel(level) {
    return level.charAt(0).toUpperCase() + level.slice(1);
}

function selectLevel(level) {
    if (!LEVELS.includes(level)) return;

    selectedLevel = level;

    updateLevelSelection();
    updateClassroomDetails();

    showToast(`${formatLevel(level)} level selected.`);
}

function updateLevelSelection() {
    getAll(".level-card").forEach(card => {
        const selected = card.dataset.level === selectedLevel;

        card.classList.toggle("selected", selected);

        const label = card.querySelector(".selection-indicator");

        if (label) {
            label.textContent = selected ? "Selected" : "Select level";
        }
    });

    setText("sideLevel", formatLevel(selectedLevel));
    setText("sessionLevel", formatLevel(selectedLevel));
}

function initializeLevels() {
    getAll(".level-card").forEach(card => {
        card.addEventListener("click", () => {
            selectLevel(card.dataset.level);
        });
    });
}

/* =====================================================
   LEARNING MODE SELECTION
===================================================== */

function updateModeDisplay() {
    const details = MODE_DETAILS[selectedMode];

    if (!details) return;

    setText("learningModeLabel", `${details.label.toUpperCase()} MODE`);
    setText("learningTitle", details.title);
    setText("learningSubtitle", details.subtitle);
    setText("sideMode", details.label);
    setText("sessionMode", details.label);

    const guidance = getElement("guidanceList");

    if (guidance) {
        guidance.replaceChildren();

        details.guidance.forEach(item => {
            const li = document.createElement("li");
            li.textContent = item;
            guidance.appendChild(li);
        });
    }
}

function initializeModes() {
    getAll("[data-mode]").forEach(button => {
        button.addEventListener("click", () => {
            const mode = button.dataset.mode;

            if (!MODES.includes(mode)) return;

            selectedMode = mode;
            startLearning(mode);
        });
    });
}

/* =====================================================
   START A LEARNING SESSION
===================================================== */

function clearChat() {
    conversationHistory = [];
    sessionStarted = false;
    sessionPracticeCounted = false;

    const messages = getElement("chatMessages");

    if (messages) {
        messages.replaceChildren();

        const empty = document.createElement("div");
        empty.className = "empty-chat";

        const icon = document.createElement("div");
        icon.className = "empty-chat-icon";
        icon.textContent = "✦";

        const heading = document.createElement("h3");
        heading.textContent = "Your learning journey starts here";

        const paragraph = document.createElement("p");
        paragraph.textContent = "Your AI mentor will guide you through this topic.";

        empty.append(icon, heading, paragraph);
        messages.appendChild(empty);
    }

    setVisible("chatError", false);
}

function restoreActiveSession(expectedMode = null) {
    try {
        const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
        if (!raw) return false;

        const saved = JSON.parse(raw);

        if (
            !saved ||
            !TOPICS.includes(saved.topic) ||
            !LEVELS.includes(saved.level) ||
            !MODES.includes(saved.mode) ||
            !Array.isArray(saved.history) ||
            saved.history.length === 0
        ) {
            return false;
        }

        if (expectedMode !== null && (
            saved.topic !== selectedTopic ||
            saved.level !== selectedLevel ||
            saved.mode !== expectedMode
        )) {
            return false;
        }

        selectedTopic = saved.topic;
        selectedLevel = saved.level;
        selectedMode = saved.mode;

        clearChat();

        conversationHistory = saved.history
            .filter(item =>
                item &&
                ["user", "assistant"].includes(item.role) &&
                typeof item.content === "string"
            )
            .slice(-CONFIG.maxHistory);

        if (conversationHistory.length === 0) return false;

        sessionStarted = true;
        sessionPracticeCounted = Boolean(saved.sessionPracticeCounted);

        conversationHistory.forEach(item => {
            appendMessage(item.role, item.content);
        });

        updateClassroomDetails();
        updateLevelSelection();
        updateModeDisplay();

        return true;

    } catch (error) {
        console.warn("Could not restore active session:", error);
        return false;
    }
}

async function startLearning(mode) {
    if (!MODES.includes(mode) || isSending) return;

    selectedMode = mode;

    if (restoreActiveSession(mode)) {
        showPage("learningPage");
        showToast("Your previous session has been restored.");
        return;
    }

    rememberTopic(selectedTopic);

    clearChat();
    updateClassroomDetails();
    updateLevelSelection();
    updateModeDisplay();

    showPage("learningPage");

    const starter = MODE_DETAILS[mode].starter;

    await sendMessage(starter, {
        hiddenUserMessage: true,
        initialMessage: true
    });
}

/* =====================================================
   MESSAGE DISPLAY
===================================================== */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function renderMessageText(text) {
    let safe = escapeHTML(text);

    // Inline code
    safe = safe.replace(/`([^`\n]+)`/g, "<code>$1</code>");

    // Bold text
    safe = safe.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

    // Italic text
    safe = safe.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");

    // Basic headings
    safe = safe.replace(/^### (.+)$/gm, "<h3>$1</h3>");
    safe = safe.replace(/^## (.+)$/gm, "<h2>$1</h2>");
    safe = safe.replace(/^# (.+)$/gm, "<h1>$1</h1>");

    const lines = safe.split("\n");
    const output = [];

    let listType = null;

    function closeList() {
        if (listType) {
            output.push(`</${listType}>`);
            listType = null;
        }
    }

    for (const line of lines) {
        const unordered = line.match(/^\s*[-*]\s+(.+)/);
        const ordered = line.match(/^\s*\d+[.)]\s+(.+)/);

        if (unordered) {
            if (listType !== "ul") {
                closeList();
                output.push("<ul>");
                listType = "ul";
            }
            output.push(`<li>${unordered[1]}</li>`);
            continue;
        }

        if (ordered) {
            if (listType !== "ol") {
                closeList();
                output.push("<ol>");
                listType = "ol";
            }
            output.push(`<li>${ordered[1]}</li>`);
            continue;
        }

        closeList();

        if (/^<h[1-3]>/.test(line)) {
            output.push(line);
        } else if (line.trim()) {
            output.push(`<p>${line}</p>`);
        }
    }

    closeList();

    return output.join("");
}

function removeQuizMarkers(text) {
    return text
        .replace(/\[\[QUIZ_RESULT:(?:CORRECT|INCORRECT)\]\]/gi, "")
        .trim();
}

function appendMessage(role, content, hidden = false) {
    const container = getElement("chatMessages");
    if (!container) return;

    container.querySelector(".empty-chat")?.remove();

    const message = document.createElement("div");
    message.className = `message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "assistant" ? "D" : "Y";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    if (role === "assistant") {
        const cleaned = removeQuizMarkers(content);
        bubble.innerHTML = renderMessageText(cleaned);
    } else {
        bubble.textContent = content;
    }

    if (hidden) {
        message.classList.add("hidden-message");
        message.style.display = "none";
    }

    message.append(avatar, bubble);
    container.appendChild(message);

    container.scrollTop = container.scrollHeight;
}

function showTyping() {
    const container = getElement("chatMessages");
    if (!container) return;

    const typing = document.createElement("div");
    typing.className = "message assistant";
    typing.id = "typingIndicator";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "D";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble typing-indicator";

    for (let i = 0; i < 3; i++) {
        bubble.appendChild(document.createElement("span"));
    }

    typing.append(avatar, bubble);
    container.appendChild(typing);

    container.scrollTop = container.scrollHeight;
}

function removeTyping() {
    getElement("typingIndicator")?.remove();
}

/* =====================================================
   PROGRESS TRACKING
===================================================== */

function updateProgressDisplay() {
    const attempted = Number(progress.attempted) || 0;
    const correct = Number(progress.correct) || 0;
    const accuracy = attempted > 0
        ? Math.round((correct / attempted) * 100)
        : 0;

    setText("topicsCount", progress.topics.length);
    setText("practiceCount", progress.practice);
    setText("attemptedCount", attempted);
    setText("correctCount", correct);
    setText("accuracyText", `Accuracy: ${accuracy}%`);

    setText("activityTopics", progress.topics.length);
    setText("activityPractice", progress.practice);
    setText("activityAttempts", attempted);
    setText("activityCorrect", correct);
}

function recordQuizResult(reply) {
    const marker = reply.match(
        /\[\[QUIZ_RESULT:(CORRECT|INCORRECT)\]\]/i
    );

    if (!marker) return;

    progress.attempted += 1;

    if (marker[1].toUpperCase() === "CORRECT") {
        progress.correct += 1;
    }

    saveProgress();
    updateProgressDisplay();
}

function recordPractice() {
    if (sessionPracticeCounted) return;

    progress.practice += 1;
    sessionPracticeCounted = true;

    saveProgress();
    updateProgressDisplay();
}

function addActivityEntry() {
    const entry = {
        topic: selectedTopic,
        mode: selectedMode,
        level: selectedLevel,
        date: new Date().toISOString()
    };

    progress.history.unshift(entry);
    progress.history = progress.history.slice(0, 30);

    saveProgress();
}

function updateActivityDisplay() {
    updateProgressDisplay();

    const container = getElement("activityHistory");
    if (!container) return;

    container.replaceChildren();

    if (!progress.history.length) {
        const empty = document.createElement("p");
        empty.className = "empty-state";
        empty.textContent = "Your learning activity will appear here.";
        container.appendChild(empty);
        return;
    }

    progress.history.slice(0, 15).forEach(entry => {
        const row = document.createElement("div");
        row.className = "activity-history-item";

        const left = document.createElement("strong");
        left.textContent = entry.topic;

        const right = document.createElement("span");

        const date = new Date(entry.date);
        right.textContent = `${formatLevel(entry.level)} · ${MODE_DETAILS[entry.mode]?.label || "Learn"} · ${date.toLocaleDateString()}`;

        row.append(left, right);
        container.appendChild(row);
    });
}

function resetProgress() {
    const confirmed = window.confirm(
        "Are you sure you want to reset all learning progress and activity? This cannot be undone."
    );

    if (!confirmed) return;

    progress = {
        topics: [],
        practice: 0,
        attempted: 0,
        correct: 0,
        history: []
    };

    saveProgress();
    updateProgressDisplay();
    updateActivityDisplay();

    showToast("Learning progress has been reset.");
}

/* =====================================================
   SEND MESSAGE TO AI
===================================================== */

async function sendMessage(rawMessage, options = {}) {
    const message = String(rawMessage || "").trim();

    if (!message || isSending) return;

    if (message.length > CONFIG.maxMessageLength) {
        showToast("Your message is too long.");
        return;
    }

    const input = getElement("chatInput");
    const sendButton = getElement("sendButton");
    const errorBox = getElement("chatError");

    isSending = true;

    if (sendButton) sendButton.disabled = true;
    if (input) input.disabled = true;

    setVisible("chatError", false);

    if (!options.hiddenUserMessage) {
        appendMessage("user", message);
    }

    showTyping();

    try {
        const history = conversationHistory.slice(-CONFIG.maxHistory);

        const response = await fetch(CONFIG.api, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: message,
                topic: selectedTopic,
                level: selectedLevel,
                mode: selectedMode,
                history: history
            })
        });

        const data = await response.json();

        removeTyping();

        if (!response.ok || !data.success) {
            throw new Error(
                data.error || "The AI could not complete your request."
            );
        }

        const reply = data.reply;

        if (!reply || !reply.trim()) {
            throw new Error("The AI returned an empty response.");
        }

        if (!options.hiddenUserMessage) {
            conversationHistory.push({
                role: "user",
                content: message
            });
        }

        conversationHistory.push({
            role: "assistant",
            content: reply
        });

        conversationHistory = conversationHistory.slice(-CONFIG.maxHistory);

        appendMessage("assistant", reply);

        if (selectedMode === "quiz" && !options.initialMessage) {
            recordQuizResult(reply);
        }

        if (selectedMode === "practice" && !options.initialMessage) {
            recordPractice();
        }

        if (!sessionStarted) {
            sessionStarted = true;
            addActivityEntry();
            updateActivityDisplay();
        }

        saveActiveSession();

    } catch (error) {
        removeTyping();

        console.error("DigiMentor AI request failed:", error);

        if (errorBox) {
            errorBox.textContent = error.message ||
                "Something went wrong. Please try again.";
            errorBox.classList.remove("hidden");
        }

        if (!options.hiddenUserMessage) {
            showToast("Your message could not be sent.");
        }

    } finally {
        isSending = false;

        if (sendButton) sendButton.disabled = false;
        if (input) {
            input.disabled = false;
            input.focus();
        }
    }
}

/* =====================================================
   CHAT INPUT
===================================================== */

function initializeChatInput() {
    const input = getElement("chatInput");
    const sendButton = getElement("sendButton");

    async function submitMessage() {
        if (!input || isSending) return;

        const message = input.value.trim();

        if (!message) return;

        input.value = "";
        await sendMessage(message);
    }

    sendButton?.addEventListener("click", submitMessage);

    input?.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submitMessage();
        }
    });
}

/* =====================================================
   NEW SESSION
===================================================== */

function newSession() {
    if (isSending) {
        showToast("Please wait for the current response to finish.");
        return;
    }

    const previousTopic = selectedTopic;
    const previousMode = selectedMode;

    localStorage.removeItem(ACTIVE_SESSION_KEY);
    clearChat();
    updateModeDisplay();

    showToast("Starting a fresh session.");

    startLearning(previousMode);

    selectedTopic = previousTopic;
}

/* =====================================================
   CONNECTION STATUS
===================================================== */

async function checkAIConnection() {
    const status = getElement("connectionStatus");
    if (!status) return;

    try {
        const response = await fetch(CONFIG.health, {
            method: "GET",
            cache: "no-store"
        });

        const data = await response.json();

        if (response.ok && data.status === "connected") {
            status.classList.add("connected");
            status.classList.remove("disconnected");
            status.innerHTML = '<span class="status-dot"></span> AI connected';
        } else {
            status.classList.add("disconnected");
            status.classList.remove("connected");
            status.innerHTML = '<span class="status-dot"></span> AI unavailable';
        }

    } catch (error) {
        status.classList.add("disconnected");
        status.classList.remove("connected");
        status.innerHTML = '<span class="status-dot"></span> AI unavailable';
    }
}

/* =====================================================
   NAVIGATION INITIALISATION
===================================================== */

function initializeNavigation() {
    getElement("homeNav")?.addEventListener("click", openHome);
    getElement("brandHome")?.addEventListener("click", event => {
        event.preventDefault();
        openHome();
    });

    getElement("libraryNav")?.addEventListener("click", openTopicLibrary);
    getElement("activityNav")?.addEventListener("click", openActivity);

    getElement("openSettings")?.addEventListener("click", openSettings);
    getElement("topSettings")?.addEventListener("click", openSettings);
    getElement("classroomSettings")?.addEventListener("click", openSettings);
    getElement("learningSettings")?.addEventListener("click", openSettings);
    getElement("learningPreferences")?.addEventListener("click", openSettings);

    getElement("backToHome")?.addEventListener("click", openHome);
    getElement("backToClassroom")?.addEventListener("click", openClassroom);
    getElement("activityBack")?.addEventListener("click", openHome);

    getElement("settingsBack")?.addEventListener("click", () => {
        showPage(previousPage);
    });

    getElement("continueLearning")?.addEventListener("click", openClassroom);

    getElement("newSession")?.addEventListener("click", newSession);

    getElement("resetProgress")?.addEventListener("click", resetProgress);

    getElement("changeTopic")?.addEventListener("click", openHome);
}

/* =====================================================
   VALIDATE SAVED DATA
===================================================== */

function validateSavedData() {
    if (!["light", "dark", "system"].includes(settings.theme)) {
        settings.theme = DEFAULT_SETTINGS.theme;
    }

    if (!["violet", "ocean", "forest", "rose", "sunset"].includes(settings.palette)) {
        settings.palette = DEFAULT_SETTINGS.palette;
    }

    if (!Number.isFinite(settings.fontScale)) {
        settings.fontScale = DEFAULT_SETTINGS.fontScale;
    }

    settings.fontScale = Math.max(0.85, Math.min(1.4, settings.fontScale));

    if (!["compact", "normal", "relaxed", "wide"].includes(settings.spacing)) {
        settings.spacing = DEFAULT_SETTINGS.spacing;
    }
if (!Array.isArray(progress.topics)) progress.topics = [];
    if (!Array.isArray(progress.history)) progress.history = [];

    progress.practice = Math.max(0, Number(progress.practice) || 0);
    progress.attempted = Math.max(0, Number(progress.attempted) || 0);
    progress.correct = Math.max(0, Number(progress.correct) || 0);
    progress.correct = Math.min(progress.correct, progress.attempted);
}

/* =====================================================
   APPLICATION INITIALISATION
===================================================== */

function initializeApp() {
    validateSavedData();

    selectedLevel = "beginner";
    selectedMode = "learn";

    applySettings();
    initializeSettings();
    initializeLearnerProfile();
    initializeTopics();
    initializeLevels();
    initializeModes();
    initializeNavigation();
    initializeMobileNavigation();
    initializeChatInput();

    restoreActiveSession();

    updateClassroomDetails();
    updateLevelSelection();
    updateModeDisplay();
    updateProgressDisplay();
    updateActivityDisplay();

    showPage("homePage");

    checkAIConnection();

    console.log("DigiMentor AI initialized successfully.");
}

/* =====================================================
   START APPLICATION
===================================================== */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp, { once: true });
} else {
    initializeApp();
}


/* =====================================================
   LOCAL LEARNER PROFILE
===================================================== */

function initializeLearnerProfile() {
    const overlay = getElement("welcomeOverlay");
    const nameInput = getElement("learnerNameInput");
    const continueButton = getElement("welcomeContinue");
    const errorElement = getElement("welcomeError");
    const editButton = getElement("profileEdit");
    const logoutButton = getElement("logoutButton");

    let editing = false;

    function readName() {
        try {
            return localStorage.getItem("digimentor_learner_name") || "";
        } catch (error) {
            return "";
        }
    }

    function displayLearnerName(name) {
        const cleanName = String(name || "").trim().slice(0, 40);
        const nameElement = getElement("profileName");
        const avatar = document.querySelector(".profile-avatar");

        if (nameElement) {
            nameElement.textContent = cleanName || "My learning space";
        }

        if (avatar) {
            avatar.textContent = cleanName ? Array.from(cleanName)[0].toUpperCase() : "L";
        }
    }

    function openDialog(isEditing) {
        if (!overlay || !nameInput) return;

        editing = Boolean(isEditing);
        const currentName = readName();

        setText(
            "welcomeTitle",
            editing ? "Edit your learner profile" : "Welcome to DigiMentor AI"
        );
        setText(
            "welcomeContinue",
            editing ? "Save changes" : "Continue to DigiMentor"
        );

        nameInput.value = currentName;
        if (errorElement) errorElement.textContent = "";

        overlay.classList.remove("hidden");
        window.setTimeout(() => nameInput.focus(), 80);
    }

    function closeDialog() {
        overlay?.classList.add("hidden");
    }

    function saveName() {
        const cleanName = String(nameInput?.value || "").trim().slice(0, 40);

        if (!cleanName) {
            if (errorElement) errorElement.textContent = "Please enter your name to continue.";
            nameInput?.focus();
            return;
        }

        try {
            localStorage.setItem("digimentor_learner_name", cleanName);
        } catch (error) {
            if (errorElement) errorElement.textContent = "Your browser could not save this profile.";
            return;
        }

        displayLearnerName(cleanName);
        closeDialog();
        showToast(editing ? "Learner profile updated." : `Welcome, ${cleanName}!`);
    }

    displayLearnerName(readName());

    if (!readName()) {
        openDialog(false);
    }

    editButton?.addEventListener("click", () => openDialog(true));

    logoutButton?.addEventListener("click", () => {
        try {
            localStorage.removeItem("digimentor_learner_name");
        } catch (error) {
            showToast("Could not clear the learner profile.");
            return;
        }

        displayLearnerName("");
        openDialog(false);
    });

    continueButton?.addEventListener("click", saveName);

    nameInput?.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            saveName();
        }
    });
}
