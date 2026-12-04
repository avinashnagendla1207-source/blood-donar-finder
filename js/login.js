(function () {
  "use strict";

  const form = document.getElementById("authForm");
  const message = document.getElementById("authMessage");
  const accountCapacity = document.getElementById("accountCapacity");
  const captchaPrompt = document.getElementById("captchaPrompt");
  const captchaAnswer = document.getElementById("captchaAnswer");
  const nameInput = document.getElementById("name");
  const password = document.getElementById("password");
  const guestAccessNote = document.getElementById("guestAccessNote");
  const toggle = document.getElementById("authToggle");
  let isSignIn = false;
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

  function setMode(signIn) {
    isSignIn = signIn;
    let accountCount = 0;
    let accountReadFailed = false;
    try {
      accountCount = LifeLinkAuth.getAccounts().length;
    } catch {
      accountReadFailed = true;
    }
    accountCapacity.textContent = accountReadFailed
      ? "Unable to read local profiles."
      : `${accountCount} of ${LifeLinkAuth.maxLocalProfiles} local profiles used in this browser.`;
    document.getElementById("authTitle").textContent = signIn ? "Sign in" : "Create your account";
    document.getElementById("submitAuth").textContent = signIn ? "Sign in or continue as guest" : "Create local account";
    document.getElementById("authTogglePrompt").textContent = signIn ? "New here?" : "Already have an account?";
    toggle.textContent = signIn ? "Create an account" : "Sign in";
    form.noValidate = signIn;
    nameInput.required = !signIn;
    form.elements.email.required = !signIn;
    form.elements.mobile.required = !signIn;
    password.required = !signIn;
    nameInput.labels[0].textContent = signIn ? "Full name (optional)" : "Full name";
    if (!signIn) nameInput.value = "";
    password.autocomplete = signIn ? "current-password" : "new-password";
    guestAccessNote.hidden = !signIn;
    showMessage(accountReadFailed ? "Saved local account data is invalid. Unable to read local profiles." : "", accountReadFailed ? "error" : "");
    newCaptcha();
  }

  function encodeBytes(bytes) {
    return btoa(String.fromCharCode(...new Uint8Array(bytes)));
  }

  async function passwordHash(secret, salt) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Secure password hashing requires a secure browser context. Open this site using localhost or HTTPS.");
    }
    const key = await window.crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const bits = await window.crypto.subtle.deriveBits({
      name: "PBKDF2",
      salt,
      iterations: 120000,
      hash: "SHA-256"
    }, key, 256);
    return encodeBytes(bits);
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

  async function handleSubmit(event) {
    event.preventDefault();
    showMessage("", "");
    if (isSignIn) {
      if (!form.elements.agreeTerms.checked) {
        showMessage("Please agree to the terms and conditions to continue.", "error");
        return;
      }
    } else if (!form.reportValidity()) {
      return;
    }

    const answer = captchaAnswer.value.trim();
    if (!/^\d+$/.test(answer) || Number(answer) !== captchaResult) {
      showMessage("CAPTCHA answer is incorrect. Try the new challenge.", "error");
      newCaptcha();
      return;
    }

    const name = nameInput.value.trim();
    const email = form.elements.email.value.trim().toLowerCase();
    const mobile = form.elements.mobile.value.trim();
    const secret = password.value;

    try {
      if (isSignIn) {
        const account = LifeLinkAuth.findAccount(email);
        const normalizeMobile = value => String(value || "").replace(/\D/g, "");
        if (account && normalizeMobile(account.mobile) === normalizeMobile(mobile) && secret) {
          const hash = await passwordHash(secret, Uint8Array.from(atob(account.salt), char => char.charCodeAt(0)));
          if (hash === account.passwordHash) {
            account.name = name || account.name || email.split("@")[0].replace(/[._-]+/g, " ");
            account.termsAcceptedAt = new Date().toISOString();
            LifeLinkAuth.updateAccount(account);
            LifeLinkAuth.startSession(email);
            location.replace(getPostLoginUrl());
            return;
          }
        }
        LifeLinkAuth.startGuestSession({name,email,mobile});
        location.replace(getPostLoginUrl());
        return;
      } else {
        const salt = window.crypto.getRandomValues(new Uint8Array(16));
        const hash = await passwordHash(secret, salt);
        LifeLinkAuth.createAccount({
          name,
          email,
          mobile,
          salt: encodeBytes(salt),
          passwordHash: hash,
          termsAcceptedAt: new Date().toISOString()
        });
      }

      LifeLinkAuth.startSession(email);
      location.replace(getPostLoginUrl());
    } catch (error) {
      showMessage(error.message || "Unable to save the local profile in this browser.", "error");
      try {
        accountCapacity.textContent = `${LifeLinkAuth.getAccounts().length} of ${LifeLinkAuth.maxLocalProfiles} local profiles used in this browser.`;
      } catch {
        accountCapacity.textContent = "";
      }
      newCaptcha();
    }
  }

  toggle.addEventListener("click", () => setMode(!isSignIn));
  document.getElementById("refreshCaptcha").addEventListener("click", () => {
    newCaptcha();
    showMessage("", "");
  });
  form.addEventListener("submit", handleSubmit);
  let hasAccounts = false;
  try {
    hasAccounts = LifeLinkAuth.getAccounts().length > 0;
  } catch {
    showMessage("Saved local account data is invalid. Unable to read local profiles.", "error");
  }
  setMode(hasAccounts);
})();
