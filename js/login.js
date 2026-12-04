(function () {
  "use strict";

  const credentials = {
    email: "visitor@lifelink.test",
    mobile: "9000012345",
    password: "LifeLink@123"
  };
  const form = document.getElementById("authForm");
  const message = document.getElementById("authMessage");
  const captchaPrompt = document.getElementById("captchaPrompt");
  const captchaAnswer = document.getElementById("captchaAnswer");
  let captchaResult = 0;

  function showMessage(text, type) {
    message.textContent = text;
    message.className = "auth-message" + (type ? " " + type : "");
  }

  function newCaptcha() {
    const first = Math.floor(Math.random() * 9) + 1;
    const second = Math.floor(Math.random() * 9) + 1;
    const add = Math.random() >= 0.5;
    captchaResult = add ? first + second : Math.abs(first - second);
    captchaPrompt.textContent = `${first} ${add ? "+" : "−"} ${second} = ?`;
    captchaAnswer.value = "";
  }

  function getPostLoginUrl() {
    const allowedPages = new Set([
      "index.html","find-donor.html","blood-banks.html","request-blood.html",
      "become-donor.html","dashboard.html","guide.html"
    ]);
    const requested = new URLSearchParams(location.search).get("next") || "index.html";
    const destination = new URL(requested, location.href);
    const basePath = new URL(".", location.href).pathname;
    const relativePath = destination.pathname.startsWith(basePath)
      ? destination.pathname.slice(basePath.length)
      : "";
    if (!allowedPages.has(relativePath)) return "index.html";
    return relativePath + destination.search + destination.hash;
  }

  function handleSubmit(event) {
    event.preventDefault();
    showMessage("", "");
    if (!form.reportValidity()) return;

    const answer = captchaAnswer.value.trim();
    if (!/^\d+$/.test(answer) || Number(answer) !== captchaResult) {
      showMessage("CAPTCHA answer is incorrect. Try the new challenge.", "error");
      newCaptcha();
      return;
    }

    const email = form.elements.email.value.trim().toLowerCase();
    const mobile = form.elements.mobile.value.replace(/\D/g, "");
    if (email !== credentials.email) {
      showMessage("The email address does not match the provided access details.", "error");
      newCaptcha();
      return;
    }
    if (mobile !== credentials.mobile) {
      showMessage("The mobile number does not match the provided access details.", "error");
      newCaptcha();
      return;
    }
    if (form.elements.password.value !== credentials.password) {
      showMessage("The password does not match the provided access details.", "error");
      newCaptcha();
      return;
    }

    try {
      sessionStorage.setItem("lifelink_site_access", JSON.stringify({
        authorized: true,
        account: {
          name: "NARY Visitor",
          email: credentials.email,
          mobile: credentials.mobile
        }
      }));
      location.replace(getPostLoginUrl());
    } catch {
      showMessage("Browser session storage is unavailable. Enable browser storage and try again.", "error");
    }
  }

  document.getElementById("refreshCaptcha").addEventListener("click", () => {
    newCaptcha();
    showMessage("", "");
  });
  form.addEventListener("submit", handleSubmit);
  newCaptcha();
})();
