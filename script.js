const $ = (sel, parent = document) => parent.querySelector(sel);

const EMAIL_TO = "service@appliancerepairusa.com";

const EMAILJS = {
  publicKey: "YOUR_EMAILJS_PUBLIC_KEY",
  serviceId: "YOUR_EMAILJS_SERVICE_ID",
  templateId: "YOUR_EMAILJS_TEMPLATE_ID",
};

function onlyDigits(value) {
  return (value || "").replace(/\D/g, "");
}

function formatUsPhone(raw) {
  const d = onlyDigits(raw);
  const digits = d.startsWith("1") ? d.slice(1, 11) : d.slice(0, 10);
  const a = digits.slice(0, 3);
  const b = digits.slice(3, 6);
  const c = digits.slice(6, 10);
  if (digits.length <= 3) return a ? `(${a}` : "";
  if (digits.length <= 6) return `(${a}) ${b}`;
  return `(${a}) ${b}-${c}`;
}

function isValidUsPhone(value) {
  const d = onlyDigits(value);
  const digits = d.startsWith("1") ? d.slice(1) : d;
  return digits.length === 10;
}

function validateName(value) {
  const v = (value || "").trim();
  if (!v) return "Please enter your name.";
  if (v.length < 2) return "Name is too short.";
  if (v.length > 60) return "Name is too long.";
  if (!/^[a-zA-ZÀ-ÿ' -]+$/.test(v)) return "Use letters, spaces, apostrophe or hyphen.";
  return "";
}

function validateProblem(value) {
  const v = (value || "").trim();
  if (!v) return "Please describe the issue.";
  if (v.length < 10) return "Please add a bit more detail (min 10 characters).";
  if (v.length > 700) return "Description is too long (max 700 characters).";
  return "";
}

function setFieldState(fieldEl, errorEl, message) {
  const wrapper = fieldEl.closest(".field") || fieldEl.parentElement;
  if (message) {
    wrapper?.classList.add("invalid");
    errorEl.textContent = message;
    fieldEl.setAttribute("aria-invalid", "true");
  } else {
    wrapper?.classList.remove("invalid");
    errorEl.textContent = "";
    fieldEl.removeAttribute("aria-invalid");
  }
}

function wireMobileMenu() {
  const btn = $(".menu-btn");
  const menu = $("#mobile-menu");
  if (!btn || !menu) return;

  const close = () => {
    btn.setAttribute("aria-expanded", "false");
    menu.hidden = true;
  };

  btn.addEventListener("click", () => {
    const expanded = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!expanded));
    menu.hidden = expanded;
  });

  menu.addEventListener("click", (e) => {
    const target = e.target;
    if (target instanceof HTMLAnchorElement) close();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
}

function wireSmoothAnchors() {
  document.addEventListener("click", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLAnchorElement)) return;
    const href = target.getAttribute("href") || "";
    if (!href.startsWith("#") || href === "#") return;

    const el = document.querySelector(href);
    if (!(el instanceof HTMLElement)) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", href);
  });
}

function wireForm() {
  const form = $("#booking-form");
  if (!(form instanceof HTMLFormElement)) return;

  const name = $("#name");
  const phone = $("#phone");
  const problem = $("#problem");
  const consent = $("#consent");

  const nameErr = $("#name-error");
  const phoneErr = $("#phone-error");
  const problemErr = $("#problem-error");
  const consentErr = $("#consent-error");
  const success = $("#form-success");

  if (
    !(name instanceof HTMLInputElement) ||
    !(phone instanceof HTMLInputElement) ||
    !(problem instanceof HTMLTextAreaElement) ||
    !(consent instanceof HTMLInputElement) ||
    !(nameErr instanceof HTMLElement) ||
    !(phoneErr instanceof HTMLElement) ||
    !(problemErr instanceof HTMLElement) ||
    !(consentErr instanceof HTMLElement) ||
    !(success instanceof HTMLElement)
  ) {
    return;
  }

  const validateAll = () => {
    const nameMsg = validateName(name.value);
    const phoneMsg = !phone.value.trim()
      ? "Please enter your phone number."
      : isValidUsPhone(phone.value)
        ? ""
        : "Enter a valid US phone number (10 digits).";
    const problemMsg = validateProblem(problem.value);
    const consentMsg = consent.checked ? "" : "Consent is required.";

    setFieldState(name, nameErr, nameMsg);
    setFieldState(phone, phoneErr, phoneMsg);
    setFieldState(problem, problemErr, problemMsg);

    if (consentMsg) {
      consentErr.textContent = consentMsg;
      consent.setAttribute("aria-invalid", "true");
    } else {
      consentErr.textContent = "";
      consent.removeAttribute("aria-invalid");
    }

    return !(nameMsg || phoneMsg || problemMsg || consentMsg);
  };

  name.addEventListener("blur", () => setFieldState(name, nameErr, validateName(name.value)));
  problem.addEventListener("blur", () => setFieldState(problem, problemErr, validateProblem(problem.value)));

  phone.addEventListener("input", () => {
    const before = phone.value;
    const formatted = formatUsPhone(before);
    phone.value = formatted;
    if (phoneErr.textContent) {
      const msg = isValidUsPhone(phone.value) ? "" : "Enter a valid US phone number (10 digits).";
      setFieldState(phone, phoneErr, msg);
    }
  });

  phone.addEventListener("blur", () => {
    const msg = !phone.value.trim()
      ? "Please enter your phone number."
      : isValidUsPhone(phone.value)
        ? ""
        : "Enter a valid US phone number (10 digits).";
    setFieldState(phone, phoneErr, msg);
  });

  consent.addEventListener("change", () => {
    if (consent.checked) {
      consentErr.textContent = "";
      consent.removeAttribute("aria-invalid");
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    success.hidden = true;

    if (!validateAll()) {
      const firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid instanceof HTMLElement) firstInvalid.focus();
      return;
    }

    const payload = {
      name: name.value.trim(),
      phone: phone.value.trim(),
      problem: problem.value.trim(),
      page: location.href,
      ts: new Date().toISOString(),
    };

    const canUseEmailJs =
      typeof window.emailjs !== "undefined" &&
      EMAILJS.publicKey &&
      EMAILJS.serviceId &&
      EMAILJS.templateId &&
      !Object.values(EMAILJS).some((v) => String(v).includes("YOUR_EMAILJS_"));

    const setBusy = (busy) => {
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn instanceof HTMLButtonElement) {
        submitBtn.disabled = busy;
        submitBtn.textContent = busy ? "Sending..." : "Submit request";
      }
    };

    const showSuccess = () => {
      form.reset();
      success.hidden = false;
      success.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };

    const showSendError = () => {
      success.hidden = false;
      success.innerHTML =
        "<strong>Couldn’t auto-send.</strong><span>Please tap to email us your request.</span>";
      const subject = encodeURIComponent("New service request — Appliance Repair USA");
      const body = encodeURIComponent(
        `Name: ${payload.name}\nPhone: ${payload.phone}\nProblem: ${payload.problem}\nPage: ${payload.page}\nTime: ${payload.ts}\n`,
      );
      success.addEventListener(
        "click",
        () => {
          window.location.href = `mailto:${EMAIL_TO}?subject=${subject}&body=${body}`;
        },
        { once: true },
      );
      success.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };

    setBusy(true);

    if (canUseEmailJs) {
      try {
        window.emailjs.init({ publicKey: EMAILJS.publicKey });
      } catch {
        // ignore, send will fail and fall back
      }

      window.emailjs
        .send(EMAILJS.serviceId, EMAILJS.templateId, {
          to_email: EMAIL_TO,
          from_name: payload.name,
          phone: payload.phone,
          problem: payload.problem,
          page: payload.page,
          time: payload.ts,
        })
        .then(() => showSuccess())
        .catch(() => showSendError())
        .finally(() => setBusy(false));
      return;
    }

    setBusy(false);
    showSendError();
  });
}

function setYear() {
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
}

wireMobileMenu();
wireSmoothAnchors();
wireForm();
setYear();

