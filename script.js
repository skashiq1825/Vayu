import { observeAuthState } from "./auth.js";

let count = 1;

let continueButton = document.querySelectorAll(".continue-btn");
let onboardingWrapper = document.querySelector(".onboarding-wrapper");

const onboardingCompleted = localStorage.getItem(
    "vayu_onboarding_completed"
);

// ── 1. Returning visitor check ────────────────
if (onboardingCompleted === "true") {

    observeAuthState((user) => {

        if (user) {
            window.location.replace("dashboard.html");
        } else {
            window.location.replace("login.html");
        }

    });

}


// ── 2. Onboarding navigation ──────────────────
continueButton.forEach((btn) => {

    btn.addEventListener("click", () => {

        count += 1;

        if (count === 2) {

            gsap.to(onboardingWrapper, {
                x: "-100vw",
                duration: 0.5,
                ease: "power2.out"
            });

        }

        else if (count === 3) {

            gsap.to(onboardingWrapper, {
                x: "-200vw",
                duration: 0.5,
                ease: "power2.out"
            });

        }

        else {

            // Mark onboarding as completed
            localStorage.setItem(
                "vayu_onboarding_completed",
                "true"
            );

            // Check Firebase login session
            observeAuthState((user) => {

                if (user) {
                    window.location.replace("dashboard.html");
                } else {
                    window.location.replace("login.html");
                }

            });

        }

    });

});