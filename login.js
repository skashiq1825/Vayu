import { signupUser, loginUser, observeAuthState } from "./auth.js";
document.addEventListener("DOMContentLoaded", () => {
        // AUTHENTICATION GUARD
    observeAuthState((user) => {
        if (user) {
            window.location.replace("./dashboard.html");
        }
    });
    const cardFrame = document.querySelector(".auth-card-frame");
    const backBtn = document.getElementById("btn-back");
    const views = {
        welcome: document.getElementById("view-welcome"),
        signup: document.getElementById("view-signup"),
        login: document.getElementById("view-login")
    };

    const signupForm = document.getElementById("signup-form");
    const loginForm = document.getElementById("login-form");
    const openSignupBtn = document.getElementById("btn-open-signup");
    const openLoginFromWelcomeBtn = document.getElementById("btn-welcome-login");
    const forgotPasswordBtn = document.getElementById("btn-forgot-password");
    const switchViewButtons = document.querySelectorAll("[data-switch-view]");
    const googleButtons = document.querySelectorAll("[data-google-action]");
    const passwordToggleButtons = document.querySelectorAll(".toggle-password");

    const statusElements = {
        welcome: document.getElementById("welcome-status"),
        signup: document.getElementById("signup-status"),
        login: document.getElementById("login-status")
    };

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const MIN_PASSWORD_LENGTH = 6;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasGsap = typeof window.gsap !== "undefined";

    let currentView = "welcome";
    let isTransitioning = false;

    function clearAllStatuses() {
        Object.values(statusElements).forEach((el) => {
            if (!el) return;
            el.textContent = "";
            el.hidden = true;
        });
    }

    function showStatus(viewName, message) {
        const target = statusElements[viewName];
        if (!target) return;
        target.textContent = message;
        target.hidden = false;
    }

    function setFieldError(inputEl, errorEl, message) {
        if (!inputEl || !errorEl) return;
        if (message) {
            inputEl.classList.add("is-invalid");
            inputEl.setAttribute("aria-invalid", "true");
            errorEl.textContent = message;
            errorEl.classList.add("is-visible");
        } else {
            inputEl.classList.remove("is-invalid");
            inputEl.removeAttribute("aria-invalid");
            errorEl.textContent = "";
            errorEl.classList.remove("is-visible");
        }
    }

    function clearFormErrors(form) {
        if (!form) return;
        form.querySelectorAll(".field-input").forEach((input) => {
            input.classList.remove("is-invalid");
            input.removeAttribute("aria-invalid");
        });
        form.querySelectorAll(".field-error").forEach((errorEl) => {
            errorEl.textContent = "";
            errorEl.classList.remove("is-visible");
        });
    }

    function updateProgressIndicator(viewName) {
        const handle = document.querySelector(".sheet-handle");
        if (!handle) return;
        const indicators = Array.from(handle.children);
        const activeIndex = viewName === "welcome" ? 0 : viewName === "signup" ? 1 : 2;
        indicators.forEach((node, idx) => {
            if (idx === activeIndex) {
                node.className = "handle-pill active";
            } else {
                node.className = "handle-dot";
            }
        });
    }

    function focusFirstElement(viewEl, viewName) {
        if (viewName === "signup") {
            document.getElementById("signup-name")?.focus();
        } else if (viewName === "login") {
            document.getElementById("login-email")?.focus();
        } else {
            openSignupBtn?.focus();
        }
    }

    function switchView(nextViewName) {
        if (!views[nextViewName] || nextViewName === currentView || isTransitioning) {
            return;
        }

        const outgoingEl = views[currentView];
        const incomingEl = views[nextViewName];

        clearAllStatuses();
        if (currentView === "signup") clearFormErrors(signupForm);
        if (currentView === "login") clearFormErrors(loginForm);

        cardFrame.setAttribute("data-active-view", nextViewName);
        backBtn.hidden = nextViewName === "welcome";
        updateProgressIndicator(nextViewName);

        const completeSwitch = () => {
            outgoingEl.hidden = true;
            outgoingEl.classList.remove("is-active");
            outgoingEl.setAttribute("aria-hidden", "true");

            incomingEl.hidden = false;
            incomingEl.classList.add("is-active");
            incomingEl.setAttribute("aria-hidden", "false");

            currentView = nextViewName;
            isTransitioning = false;
            focusFirstElement(incomingEl, nextViewName);
        };

        if (hasGsap && !prefersReducedMotion) {
            isTransitioning = true;
            window.gsap.to(outgoingEl, {
                opacity: 0,
                y: -8,
                duration: 0.18,
                ease: "power2.in",
                onComplete: () => {
                    outgoingEl.hidden = true;
                    outgoingEl.classList.remove("is-active");
                    outgoingEl.setAttribute("aria-hidden", "true");
                    window.gsap.set(outgoingEl, { clearProps: "opacity,transform" });

                    incomingEl.hidden = false;
                    incomingEl.classList.add("is-active");
                    incomingEl.setAttribute("aria-hidden", "false");

                    window.gsap.fromTo(
                        incomingEl,
                        { opacity: 0, y: 12 },
                        {
                            opacity: 1,
                            y: 0,
                            duration: 0.26,
                            ease: "power2.out",
                            clearProps: "opacity,transform",
                            onComplete: () => {
                                currentView = nextViewName;
                                isTransitioning = false;
                                focusFirstElement(incomingEl, nextViewName);
                            }
                        }
                    );
                }
            });
        } else {
            completeSwitch();
        }
    }

    // Password Visibility Toggles
    passwordToggleButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const targetId = button.getAttribute("data-target");
            const input = document.getElementById(targetId);
            if (!input) return;

            const willShow = input.type === "password";
            input.type = willShow ? "text" : "password";
            button.setAttribute("aria-pressed", String(willShow));
            const baseLabel = targetId.includes("confirm") ? "confirm password" : "password";
            button.setAttribute("aria-label", `${willShow ? "Hide" : "Show"} ${baseLabel}`);
        });
    });

    // Screen Navigation Listeners
    openSignupBtn?.addEventListener("click", () => switchView("signup"));
    openLoginFromWelcomeBtn?.addEventListener("click", () => switchView("login"));
    backBtn?.addEventListener("click", () => switchView("welcome"));

    switchViewButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const targetView = btn.getAttribute("data-switch-view");
            if (targetView) switchView(targetView);
        });
    });

    // UI-Only Secondary Actions (No Fake Auth)
    googleButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const context = btn.getAttribute("data-google-action") || currentView;
            showStatus(
                context,
                "Google Sign-In UI is ready. Authentication will be enabled once Firebase is connected."
            );
        });
    });

    forgotPasswordBtn?.addEventListener("click", () => {
        showStatus(
            "login",
            "Password recovery will be available once authentication is connected."
        );
    });

    // Sign Up Validation
    const signupName = document.getElementById("signup-name");
    const signupEmail = document.getElementById("signup-email");
    const signupPassword = document.getElementById("signup-password");
    const signupConfirmPassword = document.getElementById("signup-confirm-password");

    const signupNameError = document.getElementById("signup-name-error");
    const signupEmailError = document.getElementById("signup-email-error");
    const signupPasswordError = document.getElementById("signup-password-error");
    const signupConfirmError = document.getElementById("signup-confirm-password-error");

    function validateSignupField(field) {
        if (field === signupName) {
            const value = signupName.value.trim();
            if (!value) {
                setFieldError(signupName, signupNameError, "Please enter your full name.");
                return false;
            }
            if (value.length < 2) {
                setFieldError(signupName, signupNameError, "Full name must be at least 2 characters.");
                return false;
            }
            setFieldError(signupName, signupNameError, "");
            return true;
        }

        if (field === signupEmail) {
            const value = signupEmail.value.trim();
            if (!value) {
                setFieldError(signupEmail, signupEmailError, "Please enter your email address.");
                return false;
            }
            if (!EMAIL_REGEX.test(value)) {
                setFieldError(signupEmail, signupEmailError, "Please enter a valid email address.");
                return false;
            }
            setFieldError(signupEmail, signupEmailError, "");
            return true;
        }

        if (field === signupPassword) {
            const value = signupPassword.value;
            if (!value) {
                setFieldError(signupPassword, signupPasswordError, "Please create a password.");
                return false;
            }
            if (value.length < MIN_PASSWORD_LENGTH) {
                setFieldError(
                    signupPassword,
                    signupPasswordError,
                    `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
                );
                return false;
            }
            setFieldError(signupPassword, signupPasswordError, "");
            return true;
        }

        if (field === signupConfirmPassword) {
            const value = signupConfirmPassword.value;
            if (!value) {
                setFieldError(signupConfirmPassword, signupConfirmError, "Please confirm your password.");
                return false;
            }
            if (value !== signupPassword.value) {
                setFieldError(signupConfirmPassword, signupConfirmError, "Passwords do not match.");
                return false;
            }
            setFieldError(signupConfirmPassword, signupConfirmError, "");
            return true;
        }

        return true;
    }

    [signupName, signupEmail, signupPassword, signupConfirmPassword].forEach((input) => {
        input?.addEventListener("input", () => {
            clearAllStatuses();
            if (input.classList.contains("is-invalid")) {
                validateSignupField(input);
            }
            if (input === signupPassword && signupConfirmPassword.value) {
                validateSignupField(signupConfirmPassword);
            }
        });
    });

signupForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearAllStatuses();

    const fields = [signupName, signupEmail, signupPassword, signupConfirmPassword];
    let firstInvalid = null;

    fields.forEach((field) => {
        const valid = validateSignupField(field);

        if (!valid && !firstInvalid) {
            firstInvalid = field;
        }
    });

    if (firstInvalid) {
        firstInvalid.focus();
        return;
    }

    // Firebase Signup
    try {
        const user = await signupUser(
            signupName.value.trim(),
            signupEmail.value.trim(),
            signupPassword.value
        );

        showStatus(
            "signup",
            `Account created successfully! Welcome, ${user.displayName}.`
        );

        console.log("Registered User:", user);
        window.location.replace("./dashboard.html");

    } catch (error) {

        let message = "Something went wrong. Please try again.";

        switch (error.code) {
            case "auth/email-already-in-use":
                message = "This email is already registered. Please log in.";
                break;

            case "auth/invalid-email":
                message = "Please enter a valid email address.";
                break;

            case "auth/weak-password":
                message = "Your password is too weak.";
                break;

            case "auth/network-request-failed":
                message = "Network error. Please check your internet connection.";
                break;

            case "auth/too-many-requests":
                message = "Too many attempts. Please try again later.";
                break;
        }

        showStatus("signup", message);
        console.error("Signup Error:", error);
    }
});

    // Log In Validation
    const loginEmail = document.getElementById("login-email");
    const loginPassword = document.getElementById("login-password");
    const loginEmailError = document.getElementById("login-email-error");
    const loginPasswordError = document.getElementById("login-password-error");

    function validateLoginField(field) {
        if (field === loginEmail) {
            const value = loginEmail.value.trim();
            if (!value) {
                setFieldError(loginEmail, loginEmailError, "Please enter your email address.");
                return false;
            }
            if (!EMAIL_REGEX.test(value)) {
                setFieldError(loginEmail, loginEmailError, "Please enter a valid email address.");
                return false;
            }
            setFieldError(loginEmail, loginEmailError, "");
            return true;
        }

        if (field === loginPassword) {
            const value = loginPassword.value;
            if (!value) {
                setFieldError(loginPassword, loginPasswordError, "Please enter your password.");
                return false;
            }
            setFieldError(loginPassword, loginPasswordError, "");
            return true;
        }

        return true;
    }

    [loginEmail, loginPassword].forEach((input) => {
        input?.addEventListener("input", () => {
            clearAllStatuses();
            if (input.classList.contains("is-invalid")) {
                validateLoginField(input);
            }
        });
    });

  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearAllStatuses();

    const fields = [loginEmail, loginPassword];
    let firstInvalid = null;

    fields.forEach((field) => {
        const valid = validateLoginField(field);

        if (!valid && !firstInvalid) {
            firstInvalid = field;
        }
    });

    if (firstInvalid) {
        firstInvalid.focus();
        return;
    }

    try {
        const user = await loginUser(
            loginEmail.value.trim(),
            loginPassword.value
        );

        showStatus(
            "login",
            `Welcome back, ${user.displayName || user.email}!`
        );

        console.log("Logged in user:", user);
        window.location.replace("./dashboard.html");

    } catch (error) {

        let message = "Unable to login. Please try again.";

        switch (error.code) {
            case "auth/invalid-credential":
                message = "Incorrect email or password.";
                break;

            case "auth/user-not-found":
                message = "No account found with this email.";
                break;

            case "auth/wrong-password":
                message = "Incorrect password.";
                break;

            case "auth/invalid-email":
                message = "Please enter a valid email.";
                break;

            case "auth/too-many-requests":
                message = "Too many attempts. Please try again later.";
                break;

            case "auth/network-request-failed":
                message = "Network error. Check your internet connection.";
                break;
        }

        showStatus("login", message);
        console.error("Login Error:", error);
    }
});

    // Subtle GSAP Entrance Animation on Initial Load
    if (hasGsap && !prefersReducedMotion) {
        window.gsap.from(".content-sheet", {
            y: 18,
            opacity: 0,
            duration: 0.5,
            ease: "power2.out",
            clearProps: "transform,opacity"
        });
    }
});
