from pathlib import Path
import re
import shutil

root = Path(".")
html_path = root / "templates/index.html"
css_path = root / "static/style.css"
js_path = root / "static/app.js"

for path in (html_path, css_path, js_path):
    if not path.exists():
        raise SystemExit(f"Missing file: {path}")

# Backups
for path in (html_path, css_path, js_path):
    shutil.copy2(path, path.with_suffix(path.suffix + ".before-interface-update"))

html = html_path.read_text()
css = css_path.read_text()
js = js_path.read_text()

# 1. Remove the Learning preferences card from Settings.
pattern = re.compile(
    r'\s*<section class="settings-card">\s*'
    r'<div class="settings-card-heading">\s*'
    r'<span class="settings-icon">▤</span>\s*'
    r'<div><h3>Learning preferences</h3>.*?</section>',
    re.S
)
html, count = pattern.subn("", html, count=1)
if count != 1:
    raise SystemExit("Could not safely find the Learning preferences section. No files were changed.")

# 2. Replace the sidebar profile with profile-edit and logout controls.
old_profile = '''            <div class="sidebar-profile">
                <div class="profile-avatar">L</div>
                <div class="profile-details">
                    <strong id="profileName">My learning space</strong>
                    <span>Digital Marketing Student</span>
                </div>
                <span class="profile-status"></span>
            </div>'''

new_profile = '''            <div class="sidebar-profile">
                <button class="profile-main" id="profileEdit" type="button" aria-label="Edit learner profile">
                    <span class="profile-avatar">L</span>
                    <span class="profile-details">
                        <strong id="profileName">My learning space</strong>
                        <span>Digital Marketing Student</span>
                    </span>
                    <span class="profile-status"></span>
                </button>
                <button class="logout-button" id="logoutButton" type="button">
                    <span aria-hidden="true">↪</span> Log out
                </button>
            </div>'''

if old_profile not in html:
    raise SystemExit("Could not safely find the sidebar profile. No files were changed.")
html = html.replace(old_profile, new_profile, 1)

# 3. Add the welcome/profile dialog.
modal = '''
<div class="welcome-overlay hidden" id="welcomeOverlay">
    <section class="welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="welcomeTitle">
        <div class="welcome-mark">D</div>
        <p class="welcome-eyebrow">YOUR PERSONAL LEARNING SPACE</p>
        <h2 id="welcomeTitle">Welcome to DigiMentor AI</h2>
        <p class="welcome-description">Let's make your digital marketing learning experience personal. What should we call you?</p>
        <label for="learnerNameInput">Your name</label>
        <input id="learnerNameInput" type="text" maxlength="40" autocomplete="name" placeholder="Enter your name">
        <p class="welcome-error" id="welcomeError" role="alert"></p>
        <button class="welcome-continue" id="welcomeContinue" type="button">Continue to DigiMentor <span aria-hidden="true">→</span></button>
        <p class="welcome-note">Your profile is saved on this device.</p>
    </section>
</div>
'''

if 'id="welcomeOverlay"' not in html:
    marker = '<div class="toast-container" id="toastContainer" aria-live="polite"></div>'
    if marker not in html:
        raise SystemExit("Could not find the page footer insertion point. No files were changed.")
    html = html.replace(marker, modal + "\n" + marker, 1)

# 4. Make the palette differences more visible across the workspace.
palette_surfaces = {
    'body[data-palette="violet"]': ('#ffffff', '#fafaff'),
    'body[data-palette="ocean"]': ('#fafdff', '#f0f7fc'),
    'body[data-palette="forest"]': ('#fbfefb', '#eff7f0'),
    'body[data-palette="rose"]': ('#fffafd', '#fcf1f6'),
    'body[data-palette="sunset"]': ('#fffdf9', '#fbf3e9'),
}

for selector, (surface, surface_alt) in palette_surfaces.items():
    start = css.find(selector + " {")
    if start == -1:
        raise SystemExit(f"Could not find CSS palette: {selector}. No files were changed.")
    end = css.find("}", start)
    if end == -1:
        raise SystemExit(f"Could not read CSS palette block: {selector}. No files were changed.")
    block = css[start:end + 1]
    block = re.sub(r'--surface:\s*#[0-9a-fA-F]{3,8};', f'--surface: {surface};', block)
    block = re.sub(r'--surface-alt:\s*#[0-9a-fA-F]{3,8};', f'--surface-alt: {surface_alt};', block)
    css = css[:start] + block + css[end + 1:]

# Replace remaining plain white backgrounds with the theme surface variable.
css = re.sub(r'background:\s*white\s*;', 'background: var(--surface);', css, flags=re.I)

# 5. Add styling for the welcome dialog and profile controls.
extra_css = r'''

/* =====================================================
   LEARNER PROFILE AND WELCOME DIALOG
===================================================== */

.sidebar-profile {
    display: flex;
    flex-direction: column;
    gap: 9px;
    padding: 10px;
    border: 1px solid var(--border);
    border-radius: 15px;
    background: var(--surface-alt);
}

.profile-main {
    width: 100%;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 3px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--text);
    text-align: left;
}

.profile-main:hover {
    background: var(--primary-soft);
}

.profile-main .profile-details {
    flex: 1;
    min-width: 0;
}

.profile-main .profile-details strong,
.profile-main .profile-details span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.logout-button {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 11px;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--surface);
    color: var(--text-secondary);
    font-size: .88em;
    text-align: left;
}

.logout-button:hover {
    border-color: var(--danger);
    color: var(--danger);
    background: var(--surface-alt);
}

.welcome-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: grid;
    place-items: center;
    padding: 22px;
    background: rgba(20, 21, 34, .58);
    backdrop-filter: blur(7px);
    -webkit-backdrop-filter: blur(7px);
}

.welcome-overlay.hidden {
    display: none !important;
}

.welcome-dialog {
    width: min(100%, 440px);
    padding: 34px;
    border: 1px solid var(--border);
    border-radius: 22px;
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 24px 80px rgba(0, 0, 0, .22);
    animation: welcome-appear .22s ease-out;
}

.welcome-mark {
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    margin-bottom: 22px;
    border-radius: 15px;
    background: var(--primary);
    color: white;
    font-size: 23px;
    font-weight: 800;
}

.welcome-eyebrow {
    margin: 0 0 8px;
    color: var(--primary);
    font-size: .72em;
    font-weight: 800;
    letter-spacing: .13em;
}

.welcome-dialog h2 {
    margin: 0 0 10px;
    font-size: 1.65em;
    line-height: 1.25;
}

.welcome-description {
    margin: 0 0 24px;
    color: var(--text-secondary);
    font-size: .95em;
}

.welcome-dialog label {
    display: block;
    margin-bottom: 8px;
    font-size: .88em;
    font-weight: 700;
}

.welcome-dialog input {
    width: 100%;
    min-height: 48px;
    padding: 12px 14px;
    border: 1px solid var(--border);
    border-radius: 11px;
    background: var(--surface-alt);
    color: var(--text);
}

.welcome-dialog input:focus {
    border-color: var(--primary);
    outline: 3px solid var(--primary-soft);
}

.welcome-error {
    min-height: 18px;
    margin: 6px 0 8px;
    color: var(--danger);
    font-size: .8em;
}

.welcome-continue {
    width: 100%;
    min-height: 49px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    border: 0;
    border-radius: 11px;
    background: var(--primary);
    color: white;
    font-weight: 700;
    transition: background .2s ease, transform .2s ease;
}

.welcome-continue:hover {
    background: var(--primary-dark);
    transform: translateY(-1px);
}

.welcome-note {
    margin: 15px 0 0;
    color: var(--muted);
    font-size: .76em;
    text-align: center;
}

@keyframes welcome-appear {
    from { opacity: 0; transform: translateY(10px) scale(.985); }
    to { opacity: 1; transform: translateY(0) scale(1); }
}

body.reduced-motion .welcome-dialog {
    animation: none;
}

@media (max-width: 480px) {
    .welcome-dialog {
        padding: 26px 22px;
    }
}
'''

if "LEARNER PROFILE AND WELCOME DIALOG" not in css:
    css += "\n" + extra_css

# 6. Start new classrooms at Beginner / Learn; those choices remain in the classroom UI.
js = js.replace('let selectedLevel = settings.defaultLevel;', 'let selectedLevel = "beginner";', 1)
js = js.replace('let selectedMode = settings.defaultMode;', 'let selectedMode = "learn";', 1)
js = js.replace('    selectedLevel = settings.defaultLevel;\n    selectedMode = settings.defaultMode;', '    selectedLevel = "beginner";\n    selectedMode = "learn";', 1)

# 7. Replace the old browser-prompt profile function with the in-app dialog.
profile_marker = '/* =====================================================\n   LOCAL LEARNER PROFILE\n===================================================== */'
start = js.find(profile_marker)
if start == -1:
    raise SystemExit("Could not find the learner profile function. No files were changed.")

new_profile_js = r'''/* =====================================================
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
'''

js = js[:start] + new_profile_js

# Write all files only after all required transformations succeeded.
html_path.write_text(html)
css_path.write_text(css)
js_path.write_text(js)

print("Interface update applied.")
print("Backups created:")
for path in (html_path, css_path, js_path):
    print(" -", path.with_suffix(path.suffix + ".before-interface-update"))
print("Updated: settings section, learner profile, welcome dialog, logout, and palette surfaces.")
