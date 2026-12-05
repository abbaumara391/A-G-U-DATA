
/* =========================================================
   A G U DATA — SECURE DASHBOARD APPLICATION
   Supabase Authentication
   App Passcode and Unlock Sessions
   Wallet, Paystack and Protected Transactions
   ========================================================= */

(() => {
  "use strict";

  const PENDING_REFERENCE_KEY = "agu_pending_funding_reference";
  const ADVERTISEMENT_INTERVAL = 3500;

  const SECURITY_SETUP_FUNCTION = "agu-security-setup";
  const PASSCODE_SETUP_FUNCTION = "agu-passcode-setup";
  const PASSCODE_VERIFY_FUNCTION = "agu-passcode-verify";
  const UNLOCK_VALIDATE_FUNCTION = "agu-validate-unlock-session";
  const WALLET_FUNCTION = "wallet-overview";
  const HISTORY_FUNCTION = "agu-transaction-history";

  let supabaseClient = null;
  let currentUser = null;

  let unlockToken = null;
  let unlockExpiresAt = 0;

  let recentTransactions = [];
  let recentIndex = 0;

  let historyLoading = false;
  let dashboardLoading = false;
  let authFlowInProgress = false;

  let advertisementIndex = 0;
  let advertisementTimer = null;

  const $ = (id) => document.getElementById(id);

  // ---------------------------------------------------------
  // GENERAL HELPERS
  // ---------------------------------------------------------

  function showMessage(id, message, isError = false) {
    const element = $(id);
    if (!element) return;

    element.textContent = message || "";
    element.style.color = isError ? "#d94848" : "";
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function formatMoney(value, currency = "NGN") {
    const amount = Number(value || 0);

    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(amount);
    } catch {
      return `${currency} ${amount.toFixed(2)}`;
    }
  }

  function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-NG", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function firstName(fullName) {
    const cleaned = String(fullName || "").trim();
    return cleaned ? cleaned.split(/\s+/)[0] : "Customer";
  }

  function setButtonLoading(button, loading, loadingText = "Please wait...") {
    if (!button) return;

    if (loading) {
      if (!button.dataset.originalText) {
        button.dataset.originalText = button.textContent;
      }

      button.disabled = true;
      button.textContent = loadingText;
    } else {
      button.disabled = false;

      if (button.dataset.originalText) {
        button.textContent = button.dataset.originalText;
        delete button.dataset.originalText;
      }
    }
  }

  function getFunctionError(error, data) {
    return (
      data?.message ||
      data?.error ||
      error?.message ||
      "The request could not be completed."
    );
  }

  function getTransactions(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.transactions)) return data.transactions;
    if (Array.isArray(data?.data?.transactions)) {
      return data.data.transactions;
    }
    if (Array.isArray(data?.data)) return data.data;

    return [];
  }

  function clearUnlockSession() {
    unlockToken = null;
    unlockExpiresAt = 0;
  }

  function hasValidLocalUnlock() {
    return Boolean(
      unlockToken &&
      unlockExpiresAt > Date.now()
    );
  }

  function requireUnlock() {
    if (hasValidLocalUnlock()) return true;

    clearUnlockSession();
    showSecurityScreen("unlock");

    return false;
  }

  // ---------------------------------------------------------
  // SCREEN MANAGEMENT
  // ---------------------------------------------------------

  function hideAllMainScreens() {
    if ($("authView")) $("authView").hidden = true;
    if ($("securityView")) $("securityView").hidden = true;
    if ($("dashboardView")) $("dashboardView").hidden = true;
  }

  function showAuthentication() {
    hideAllMainScreens();

    if ($("authView")) $("authView").hidden = false;
  }

  function showSecurityScreen(mode) {
    hideAllMainScreens();

    if ($("securityView")) $("securityView").hidden = false;

    const setupForm = $("passcodeSetupForm");
    const unlockForm = $("passcodeUnlockForm");

    if (setupForm) setupForm.hidden = mode !== "setup";
    if (unlockForm) unlockForm.hidden = mode !== "unlock";

    if (mode === "setup") {
      showMessage("passcodeSetupMessage", "");
      $("newPasscode")?.focus();
    } else {
      showMessage("passcodeUnlockMessage", "");
      $("unlockPasscode")?.focus();
    }
  }

  function showDashboard() {
    if (!hasValidLocalUnlock()) {
      showSecurityScreen("unlock");
      return;
    }

    hideAllMainScreens();

    if ($("dashboardView")) $("dashboardView").hidden = false;
  }

  function showDashboardHome() {
    if (!requireUnlock()) return;

    if ($("historyView")) $("historyView").hidden = true;
    if ($("dashboardHome")) $("dashboardHome").hidden = false;
    if ($("siteFooter")) $("siteFooter").hidden = false;
    if ($("menuPanel")) $("menuPanel").hidden = true;
  }

  // ---------------------------------------------------------
  // SUPABASE INITIALIZATION
  // ---------------------------------------------------------

  async function loadConfigFile() {
    if (window.AGU_CONFIG) return;

    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "./config.js";
      script.onload = resolve;
      script.onerror = () => reject(
        new Error("Could not load config.js.")
      );

      document.head.appendChild(script);
    });
  }

  async function initializeSupabase() {
    await loadConfigFile();

    const config = window.AGU_CONFIG;

    if (!config?.SUPABASE_URL ||
        !config?.SUPABASE_PUBLISHABLE_KEY) {
      throw new Error(
        "Supabase configuration is missing. Check config.js."
      );
    }

    if (!window.supabase?.createClient) {
      throw new Error("Supabase library could not be loaded.");
    }

    supabaseClient = window.supabase.createClient(
      config.SUPABASE_URL,
      config.SUPABASE_PUBLISHABLE_KEY
    );
  }

  // ---------------------------------------------------------
  // AUTHENTICATION TABS
  // ---------------------------------------------------------

  function showLoginForm() {
    if ($("loginForm")) $("loginForm").hidden = false;
    if ($("signupForm")) $("signupForm").hidden = true;

    $("loginTab")?.classList.add("active");
    $("signupTab")?.classList.remove("active");

    showMessage("loginMessage", "");
    showMessage("signupMessage", "");
  }

  function showSignupForm() {
    if ($("loginForm")) $("loginForm").hidden = true;
    if ($("signupForm")) $("signupForm").hidden = false;

    $("signupTab")?.classList.add("active");
    $("loginTab")?.classList.remove("active");

    showMessage("loginMessage", "");
    showMessage("signupMessage", "");
  }

  // ---------------------------------------------------------
  // AUTHENTICATED EDGE FUNCTION HELPER
  // ---------------------------------------------------------

  async function invokeFunction(functionName, body = {}) {
    if (!supabaseClient) {
      throw new Error("Supabase is not initialized.");
    }

    const { data, error } =
      await supabaseClient.functions.invoke(functionName, {
        body
      });

    if (error) {
      throw new Error(
        data?.message ||
        data?.error ||
        error.message ||
        `${functionName} request failed.`
      );
    }

    if (data?.success === false) {
      throw new Error(getFunctionError(null, data));
    }

    return data;
  }

  // ---------------------------------------------------------
  // SECURITY STATUS
  // ---------------------------------------------------------

  async function prepareSecurityScreen() {
    if (!currentUser) {
      showAuthentication();
      return;
    }

    clearUnlockSession();
    showSecurityScreen("unlock");

    try {
      const data = await invokeFunction(
        SECURITY_SETUP_FUNCTION
      );

      if (data?.next_step === "setup_passcode") {
        showSecurityScreen("setup");
        return;
      }

      if (data?.next_step === "security_check") {
        showSecurityScreen("unlock");
        return;
      }

      if (data?.passcode_configured === false) {
        showSecurityScreen("setup");
        return;
      }

      if (data?.passcode_configured === true) {
        showSecurityScreen("unlock");
        return;
      }

      throw new Error(
        "Unexpected security status response. Please contact support."
      );

    } catch (error) {
      console.error("Security status error:", error);

      showSecurityScreen("unlock");

      showMessage(
        "passcodeUnlockMessage",
        "Security status could not be checked: " + error.message,
        true
      );
    }
  }

  // ---------------------------------------------------------
  // FIRST-TIME PASSCODE SETUP
  // ---------------------------------------------------------

  async function handlePasscodeSetup(event) {
    event.preventDefault();

    if (!currentUser) {
      showAuthentication();
      return;
    }

    const passcode = $("newPasscode")?.value || "";
    const confirmPasscode = $("confirmPasscode")?.value || "";

    if (!/^\d{6}$/.test(passcode)) {
      showMessage(
        "passcodeSetupMessage",
        "Enter exactly six digits.",
        true
      );
      return;
    }

    if (passcode !== confirmPasscode) {
      showMessage(
        "passcodeSetupMessage",
        "The two passcodes do not match.",
        true
      );
      return;
    }

    const button = $("passcodeSetupForm")
      ?.querySelector('button[type="submit"]');

    setButtonLoading(button, true, "Saving passcode...");

    try {
      await invokeFunction(PASSCODE_SETUP_FUNCTION, {
        passcode,
        confirmPasscode
      });

      $("passcodeSetupForm")?.reset();

      showMessage(
        "passcodeSetupMessage",
        "Passcode saved. Please unlock your dashboard."
      );

      showSecurityScreen("unlock");

    } catch (error) {
      console.error("Passcode setup error:", error);

      showMessage(
        "passcodeSetupMessage",
        error.message,
        true
      );
    } finally {
      setButtonLoading(button, false);
    }
  }

  // ---------------------------------------------------------
  // PASSCODE VERIFICATION
  // ---------------------------------------------------------

  async function unlockDashboard(passcode) {
    const data = await invokeFunction(
      PASSCODE_VERIFY_FUNCTION,
      { passcode }
    );

    const token = data?.unlock_token;

    if (!token) {
      throw new Error(
        "The security service did not return an unlock token."
      );
    }

    const expiresIn = Number(data?.expires_in || 600);

    if (!Number.isFinite(expiresIn) ||
        expiresIn <= 0 ||
        expiresIn > 600) {
      throw new Error("Invalid unlock session expiry.");
    }

    unlockToken = token;

    unlockExpiresAt = Date.now() + expiresIn * 1000;

    // Confirm the newly issued token with the server.
    await invokeFunction(UNLOCK_VALIDATE_FUNCTION, {
      unlock_token: unlockToken
    });

    showDashboard();

    await enterDashboard();
  }

  async function handlePasscodeUnlock(event) {
    event.preventDefault();

    if (!currentUser) {
      showAuthentication();
      return;
    }

    const passcode = $("unlockPasscode")?.value || "";

    if (!/^\d{6}$/.test(passcode)) {
      showMessage(
        "passcodeUnlockMessage",
        "Enter your six-digit passcode.",
        true
      );
      return;
    }

    const button = $("passcodeUnlockForm")
      ?.querySelector('button[type="submit"]');

    setButtonLoading(button, true, "Verifying passcode...");

    try {
      await unlockDashboard(passcode);
      $("passcodeUnlockForm")?.reset();

    } catch (error) {
      console.error("Passcode verification error:", error);

      clearUnlockSession();

      showMessage(
        "passcodeUnlockMessage",
        error.message,
        true
      );
    } finally {
      setButtonLoading(button, false);
    }
  }

  // ---------------------------------------------------------
  // SIGN UP
  // ---------------------------------------------------------

  async function handleSignup(event) {
    event.preventDefault();

    const name = $("signupName")?.value.trim();
    const email = $("signupEmail")?.value.trim();
    const password = $("signupPassword")?.value;

    if (!name || !email || !password) {
      showMessage("signupMessage", "Complete all fields.", true);
      return;
    }

    if (password.length < 8) {
      showMessage(
        "signupMessage",
        "Your password must contain at least 8 characters.",
        true
      );
      return;
    }

    const button = $("signupForm")
      ?.querySelector('button[type="submit"]');

    setButtonLoading(button, true, "Creating account...");

    try {
      const { data, error } =
        await supabaseClient.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name
            }
          }
        });

      if (error) throw error;

      if (data.session && data.user) {
        currentUser = data.user;
        await prepareSecurityScreen();
      } else {
        showMessage(
          "signupMessage",
          "Account created. Confirm your email before logging in."
        );

        $("signupForm")?.reset();
      }

    } catch (error) {
      showMessage("signupMessage", error.message, true);
    } finally {
      setButtonLoading(button, false);
    }
  }

  // ---------------------------------------------------------
  // LOGIN
  // ---------------------------------------------------------

  async function handleLogin(event) {
    event.preventDefault();

    const email = $("loginEmail")?.value.trim();
    const password = $("loginPassword")?.value;

    if (!email || !password) {
      showMessage(
        "loginMessage",
        "Enter your email and password.",
        true
      );
      return;
    }

    const button = $("loginForm")
      ?.querySelector('button[type="submit"]');

    setButtonLoading(button, true, "Logging in...");

    try {
      const { data, error } =
        await supabaseClient.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      currentUser = data.user;

      await prepareSecurityScreen();

    } catch (error) {
      showMessage("loginMessage", error.message, true);
    } finally {
      setButtonLoading(button, false);
    }
  }

  // ---------------------------------------------------------
  // LOGOUT
  // ---------------------------------------------------------

  async function handleLogout() {
    if (!supabaseClient) return;

    clearUnlockSession();

    try {
      const { error } = await supabaseClient.auth.signOut();

      if (error) throw error;

      currentUser = null;
      recentTransactions = [];

      stopAdvertisementCarousel();

      $("loginForm")?.reset();
      $("signupForm")?.reset();
      $("passcodeSetupForm")?.reset();
      $("passcodeUnlockForm")?.reset();

      showAuthentication();
      showLoginForm();

    } catch (error) {
      alert("Logout failed: " + error.message);
    }
  }

  // ---------------------------------------------------------
  // PROFILE
  // ---------------------------------------------------------

  async function loadProfile() {
    if (!currentUser) return;

    try {
      const { data, error } = await supabaseClient
        .from("profiles")
        .select("full_name")
        .eq("id", currentUser.id)
        .maybeSingle();

      if (error) throw error;

      const name =
        data?.full_name ||
        currentUser.user_metadata?.full_name ||
        currentUser.email?.split("@")[0] ||
        "Customer";

      if ($("welcomeName")) {
        $("welcomeName").textContent = firstName(name);
      }

    } catch (error) {
      console.error("Profile loading error:", error);

      const fallback =
        currentUser.user_metadata?.full_name ||
        currentUser.email?.split("@")[0] ||
        "Customer";

      if ($("welcomeName")) {
        $("welcomeName").textContent = firstName(fallback);
      }
    }
  }

  // ---------------------------------------------------------
  // WALLET BALANCE
  // Requires valid app unlock token.
  // ---------------------------------------------------------

  async function loadWallet() {
    if (!currentUser || !requireUnlock()) return;

    try {
      const data = await invokeFunction(WALLET_FUNCTION, {
        unlock_token: unlockToken
      });

      const wallet =
        data?.wallet ||
        data?.data?.wallet ||
        data?.data ||
        data;

      const balance =
        wallet?.balance ??
        wallet?.available_balance ??
        wallet?.wallet_balance ??
        0;

      if ($("walletBalance")) {
        $("walletBalance").textContent =
          formatMoney(balance, "NGN");
      }

    } catch (error) {
      console.error("Wallet loading error:", error);

      if (
        /UNLOCK_REQUIRED|UNLOCK_INVALID|UNLOCK_EXPIRED|UNLOCK_REVOKED/i
          .test(error.message)
      ) {
        clearUnlockSession();
        showSecurityScreen("unlock");
        showMessage(
          "passcodeUnlockMessage",
          "Your dashboard session expired. Unlock again."
        );
        return;
      }

      showMessage(
        "transactionsMessage",
        "Wallet information could not be refreshed: " + error.message,
        true
      );
    }
  }

  // ---------------------------------------------------------
  // TRANSACTION DISPLAY
  // ---------------------------------------------------------

  function statusHTML(status) {
    const normalized = String(status || "unknown").toLowerCase();

    let className = "status-badge";

    if (["success", "successful", "completed"].includes(normalized)) {
      className += " success";
    } else if (["pending", "processing"].includes(normalized)) {
      className += " pending";
    } else if (["failed", "cancelled", "canceled"].includes(normalized)) {
      className += " failed";
    }

    return `<span class="${className}">${escapeHTML(status || "Unknown")}</span>`;
  }

  function transactionDescription(transaction) {
    const service = String(
      transaction.service_type || "Transaction"
    ).replace(/[_-]+/g, " ");

    return service.replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
  }

  function transactionAmount(transaction) {
    return formatMoney(
      Number(transaction.amount || 0),
      transaction.currency || "NGN"
    );
  }

  // ---------------------------------------------------------
  // RECENT TRANSACTIONS
  // Three records, one visible at a time.
  // ---------------------------------------------------------

  function renderRecentTransactions() {
    const container = $("transactionsBody");
    if (!container) return;

    if (!recentTransactions.length) {
      container.innerHTML =
        '<div class="recent-empty">No transactions yet.</div>';

      if ($("recentPosition")) {
        $("recentPosition").textContent = "0 / 0";
      }

      if ($("recentPrevBtn")) $("recentPrevBtn").disabled = true;
      if ($("recentNextBtn")) $("recentNextBtn").disabled = true;

      return;
    }

    if (recentIndex >= recentTransactions.length) {
      recentIndex = 0;
    }

    container.innerHTML = recentTransactions.map(
      (transaction, index) => `
        <article class="recent-transaction-card ${
          index === recentIndex ? "active" : ""
        }">
          <div class="recent-transaction-top">
            <div class="recent-transaction-name">
              ${escapeHTML(transactionDescription(transaction))}
            </div>

            ${statusHTML(transaction.status)}
          </div>

          <div class="recent-transaction-amount">
            ${escapeHTML(transactionAmount(transaction))}
          </div>

          <div class="recent-transaction-date">
            ${escapeHTML(formatDate(transaction.created_at))}
          </div>
        </article>
      `
    ).join("");

    if ($("recentPosition")) {
      $("recentPosition").textContent =
        `${recentIndex + 1} / ${recentTransactions.length}`;
    }

    if ($("recentPrevBtn")) {
      $("recentPrevBtn").disabled =
        recentTransactions.length <= 1;
    }

    if ($("recentNextBtn")) {
      $("recentNextBtn").disabled =
        recentTransactions.length <= 1;
    }
  }

  function moveRecentTransaction(direction) {
    if (!recentTransactions.length) return;

    recentIndex += direction;

    if (recentIndex < 0) {
      recentIndex = recentTransactions.length - 1;
    }

    if (recentIndex >= recentTransactions.length) {
      recentIndex = 0;
    }

    renderRecentTransactions();
  }

  async function loadRecentTransactions() {
    if (!currentUser || !requireUnlock()) return;

    const container = $("transactionsBody");
    if (!container) return;

    container.innerHTML =
      '<div class="recent-empty">Loading transactions...</div>';

    try {
      const data = await invokeFunction(HISTORY_FUNCTION, {
        view: "recent",
        unlock_token: unlockToken
      });

      recentTransactions = getTransactions(data).slice(0, 3);
      recentIndex = 0;

      renderRecentTransactions();

    } catch (error) {
      console.error("Recent transactions error:", error);

      container.innerHTML =
        '<div class="recent-empty">Could not load transactions.</div>';

      showMessage(
        "transactionsMessage",
        error.message,
        true
      );
    }
  }

  // ---------------------------------------------------------
  // COMPLETE TRANSACTION HISTORY
  // One screen. No visible pagination.
  // The backend must return every customer transaction.
  // Never display the original Paystack reference.
  // ---------------------------------------------------------

  async function loadTransactionHistory() {
    if (!currentUser || !requireUnlock() || historyLoading) return;

    const body = $("allTransactionsBody");
    if (!body) return;

    historyLoading = true;

    body.innerHTML =
      '<tr><td colspan="5" class="empty-cell">Loading complete history...</td></tr>';

    try {
      const data = await invokeFunction(HISTORY_FUNCTION, {
        view: "history",
        unlock_token: unlockToken
      });

      const transactions = getTransactions(data);

      if (!transactions.length) {
        body.innerHTML =
          '<tr><td colspan="5" class="empty-cell">No transactions found.</td></tr>';

      } else {
        body.innerHTML = transactions.map((transaction) => {
          const customerReference =
            transaction.customer_reference
              ? escapeHTML(transaction.customer_reference)
              : "Reference pending";

          return `
            <tr>
              <td>${escapeHTML(transactionDescription(transaction))}</td>
              <td>${customerReference}</td>
              <td>${escapeHTML(transactionAmount(transaction))}</td>
              <td>${statusHTML(transaction.status)}</td>
              <td>${escapeHTML(formatDate(transaction.created_at))}</td>
            </tr>
          `;
        }).join("");
      }

      showMessage("historyMessage", "");

    } catch (error) {
      console.error("Transaction history error:", error);

      body.innerHTML =
        '<tr><td colspan="5" class="empty-cell">Could not load transaction history.</td></tr>';

      showMessage(
        "historyMessage",
        error.message,
        true
      );
    } finally {
      historyLoading = false;
    }
  }

  function openHistoryScreen() {
    if (!requireUnlock()) return;

    if ($("dashboardHome")) $("dashboardHome").hidden = true;
    if ($("historyView")) $("historyView").hidden = false;
    if ($("siteFooter")) $("siteFooter").hidden = true;
    if ($("menuPanel")) $("menuPanel").hidden = true;

    loadTransactionHistory();
  }

  // ---------------------------------------------------------
  // ADVERTISEMENT CAROUSEL
  // Four images, one visible at a time.
  // Automatic rotation every 3.5 seconds.
  // ---------------------------------------------------------

  function renderAdvertisement(index) {
    const slides = document.querySelectorAll(
      "#adsCarousel .ad-slide"
    );

    const dots = document.querySelectorAll(
      "#adIndicators .ad-dot"
    );

    if (!slides.length) return;

    advertisementIndex =
      ((index % slides.length) + slides.length) % slides.length;

    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle(
        "active",
        slideIndex === advertisementIndex
      );
    });

    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle(
        "active",
        dotIndex === advertisementIndex
      );
    });
  }

  function startAdvertisementCarousel() {
    stopAdvertisementCarousel();

    const slides = document.querySelectorAll(
      "#adsCarousel .ad-slide"
    );

    if (slides.length <= 1) return;

    renderAdvertisement(advertisementIndex);

    advertisementTimer = window.setInterval(() => {
      renderAdvertisement(advertisementIndex + 1);
    }, ADVERTISEMENT_INTERVAL);
  }

  function stopAdvertisementCarousel() {
    if (advertisementTimer !== null) {
      window.clearInterval(advertisementTimer);
      advertisementTimer = null;
    }
  }

  // ---------------------------------------------------------
  // FUNDING MODAL
  // ---------------------------------------------------------

  function openFundingModal() {
    if (!requireUnlock()) return;

    if ($("fundingOverlay")) {
      $("fundingOverlay").hidden = false;
    }

    showMessage("fundingMessage", "");
  }

  function closeFundingModal() {
    if ($("fundingOverlay")) {
      $("fundingOverlay").hidden = true;
    }
  }

  // ---------------------------------------------------------
  // PAYSTACK INITIALIZATION
  // Original reference remains private to the payment flow.
  // ---------------------------------------------------------

  async function initializeFunding() {
    if (!currentUser || !requireUnlock()) return;

    const amount = Number($("fundingAmount")?.value);

    if (!Number.isFinite(amount) || amount < 100) {
      showMessage(
        "fundingMessage",
        "The minimum wallet deposit is ₦100.",
        true
      );
      return;
    }

    const button = $("confirmFundingBtn");

    setButtonLoading(button, true, "Preparing payment...");
    showMessage("fundingMessage", "");

    try {
      const { data, error } =
        await supabaseClient.functions.invoke(
          "paystack-initialize",
          {
            body: { amount }
          }
        );

      if (error) throw error;

      if (!data || data.success === false) {
        throw new Error(
          data?.message ||
          data?.error ||
          "Payment initialization failed."
        );
      }

      const authorizationUrl =
        data.authorization_url ||
        data.data?.authorization_url;

      const reference =
        data.reference ||
        data.data?.reference;

      if (!authorizationUrl || !reference) {
        throw new Error(
          "Payment provider response is incomplete."
        );
      }

      sessionStorage.setItem(
        PENDING_REFERENCE_KEY,
        reference
      );

      window.location.assign(authorizationUrl);

    } catch (error) {
      console.error("Paystack initialization error:", error);

      showMessage(
        "fundingMessage",
        error.message,
        true
      );

      setButtonLoading(button, false);
    }
  }

  // ---------------------------------------------------------
  // PAYSTACK RETURN VERIFICATION
  // ---------------------------------------------------------

  async function verifyReturnedPayment() {
    const params = new URLSearchParams(window.location.search);

    const returnedReference =
      params.get("reference") ||
      params.get("trxref");

    const savedReference =
      sessionStorage.getItem(PENDING_REFERENCE_KEY);

    const reference =
      returnedReference || savedReference;

    if (!reference) return;

    if (
      savedReference &&
      returnedReference &&
      savedReference !== returnedReference
    ) {
      console.error("Payment reference mismatch.");
      showMessage(
        "fundingMessage",
        "Payment reference mismatch. Please contact support.",
        true
      );
      return;
    }

    if (!/^AGU[a-f0-9]{32}$/.test(reference)) {
      console.error("Unexpected payment reference format.");
      return;
    }

    showMessage(
      "fundingMessage",
      "Verifying your payment..."
    );

    try {
      const { data, error } =
        await supabaseClient.functions.invoke(
          "paystack-verify",
          {
            body: { reference }
          }
        );

      if (error) throw error;

      if (!data || data.success === false) {
        throw new Error(
          data?.message ||
          data?.error ||
          "Payment verification was not successful."
        );
      }

      sessionStorage.removeItem(PENDING_REFERENCE_KEY);

      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );

      if (
        data.status === "success" ||
        data.success === true
      ) {
        alert(
          "Payment verification completed. Your wallet is being refreshed."
        );
      } else {
        alert(
          "Payment status: " + (data.status || "Pending")
        );
      }

      await loadWallet();
      await loadRecentTransactions();

    } catch (error) {
      console.error("Payment verification error:", error);

      showMessage(
        "fundingMessage",
        "We could not confirm the payment yet. Please contact support before trying another deposit.",
        true
      );
    }
  }

  // ---------------------------------------------------------
  // SERVICE INFORMATION
  // ---------------------------------------------------------

  const serviceInformation = {
    airtime: {
      title: "Airtime",
      message:
        "Airtime services are planned. This service is not yet available for customer purchases."
    },

    data: {
      title: "Mobile data",
      message:
        "Mobile data services are planned. This service is not yet available for customer purchases."
    },

    bills: {
      title: "Bill payments",
      message:
        "Bill payment services are planned. This service is not yet available for customer purchases."
    }
  };

  function openServiceInformation(service) {
    const information = serviceInformation[service];

    if (!information) return;

    if ($("serviceModalTitle")) {
      $("serviceModalTitle").textContent = information.title;
    }

    if ($("serviceModalMessage")) {
      $("serviceModalMessage").textContent = information.message;
    }

    if ($("serviceOverlay")) {
      $("serviceOverlay").hidden = false;
    }
  }

  function closeServiceInformation() {
    if ($("serviceOverlay")) {
      $("serviceOverlay").hidden = true;
    }
  }

  // ---------------------------------------------------------
  // ENTER DASHBOARD AFTER SUCCESSFUL APP UNLOCK
  // ---------------------------------------------------------

  async function enterDashboard() {
    if (!hasValidLocalUnlock()) {
      showSecurityScreen("unlock");
      return;
    }

    if (dashboardLoading) return;

    dashboardLoading = true;

    try {
      showDashboard();

      startAdvertisementCarousel();

      await Promise.all([
        loadProfile(),
        loadWallet(),
        loadRecentTransactions()
      ]);

      await verifyReturnedPayment();

    } finally {
      dashboardLoading = false;
    }
  }

  // ---------------------------------------------------------
  // EVENT LISTENERS
  // ---------------------------------------------------------

  function attachEventListeners() {
    $("loginTab")?.addEventListener(
      "click",
      showLoginForm
    );

    $("signupTab")?.addEventListener(
      "click",
      showSignupForm
    );

    $("loginForm")?.addEventListener(
      "submit",
      handleLogin
    );

    $("signupForm")?.addEventListener(
      "submit",
      handleSignup
    );

    $("passcodeSetupForm")?.addEventListener(
      "submit",
      handlePasscodeSetup
    );

    $("passcodeUnlockForm")?.addEventListener(
      "submit",
      handlePasscodeUnlock
    );

    $("logoutBtn")?.addEventListener(
      "click",
      handleLogout
    );

    $("securityLogoutBtn")?.addEventListener(
      "click",
      handleLogout
    );

    $("fundWalletBtn")?.addEventListener(
      "click",
      openFundingModal
    );

    $("closeFundingBtn")?.addEventListener(
      "click",
      closeFundingModal
    );

    $("confirmFundingBtn")?.addEventListener(
      "click",
      initializeFunding
    );

    $("closeServiceBtn")?.addEventListener(
      "click",
      closeServiceInformation
    );

    $("serviceModalOkBtn")?.addEventListener(
      "click",
      closeServiceInformation
    );

    $("recentPrevBtn")?.addEventListener(
      "click",
      () => moveRecentTransaction(-1)
    );

    $("recentNextBtn")?.addEventListener(
      "click",
      () => moveRecentTransaction(1)
    );

    $("historyBtn")?.addEventListener(
      "click",
      openHistoryScreen
    );

    $("viewAllHistoryBtn")?.addEventListener(
      "click",
      openHistoryScreen
    );

    $("menuHistoryBtn")?.addEventListener(
      "click",
      openHistoryScreen
    );

    $("backToDashboardBtn")?.addEventListener(
      "click",
      showDashboardHome
    );

    $("menuDashboardBtn")?.addEventListener(
      "click",
      showDashboardHome
    );

    $("menuBtn")?.addEventListener("click", () => {
      if ($("menuPanel")) {
        $("menuPanel").hidden = !$("menuPanel").hidden;
      }
    });

    $("servicesGrid")?.addEventListener("click", (event) => {
      const card = event.target.closest("[data-service]");

      if (!card) return;

      openServiceInformation(card.dataset.service);
    });

    $("fundingOverlay")?.addEventListener("click", (event) => {
      if (event.target === $("fundingOverlay")) {
        closeFundingModal();
      }
    });

    $("serviceOverlay")?.addEventListener("click", (event) => {
      if (event.target === $("serviceOverlay")) {
        closeServiceInformation();
      }
    });
  }

  // ---------------------------------------------------------
  // AUTH SESSION LISTENER
  // Does not display dashboard automatically.
  // Passcode is always required after page reload.
  // ---------------------------------------------------------

  function attachAuthListener() {
    supabaseClient.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT") {
          currentUser = null;
          clearUnlockSession();
          stopAdvertisementCarousel();
          showAuthentication();
          showLoginForm();
          return;
        }

        if (session?.user) {
          currentUser = session.user;

          // A session refresh does not unlock the dashboard.
          // The user must still verify the app passcode.
          if (
            event === "TOKEN_REFRESHED" &&
            !hasValidLocalUnlock()
          ) {
            showSecurityScreen("unlock");
          }
        }
      }
    );
  }

  // ---------------------------------------------------------
  // APPLICATION STARTUP
  // ---------------------------------------------------------

  async function startApplication() {
    attachEventListeners();

    try {
      await initializeSupabase();

      attachAuthListener();

      const { data, error } =
        await supabaseClient.auth.getSession();

      if (error) throw error;

      if (data?.session?.user) {
        currentUser = data.session.user;

        // Never restore an old app unlock token from storage.
        clearUnlockSession();

        await prepareSecurityScreen();

      } else {
        currentUser = null;
        clearUnlockSession();

        showAuthentication();
        showLoginForm();
      }

    } catch (error) {
      console.error(
        "Application startup error:",
        error
      );

      showAuthentication();

      showMessage(
        "loginMessage",
        error.message || "The application could not start.",
        true
      );
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("./sw.js")
        .catch((error) => {
          console.warn(
            "Service worker registration failed:",
            error
          );
        });
    }
  }

  document.addEventListener(
    "DOMContentLoaded",
    startApplication
  );

})();
