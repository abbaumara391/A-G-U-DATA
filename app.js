
/* =========================================================
   A G U DATA — DASHBOARD APPLICATION
   Supabase Authentication, Wallet, Paystack and Transactions
   ========================================================= */

(() => {
  "use strict";

  const CONFIG_FILE = "./config.js";
  const PENDING_REFERENCE_KEY = "agu_pending_funding_reference";
  const PAGE_SIZE = 10;

  let supabaseClient = null;
  let currentUser = null;
  let historyPage = 1;
  let historyHasNext = false;
  let isLoadingHistory = false;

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
      button.dataset.originalText = button.textContent;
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

  function showDashboard() {
    if ($("authView")) $("authView").hidden = true;
    if ($("dashboardView")) $("dashboardView").hidden = false;
  }

  function showAuthentication() {
    if ($("dashboardView")) $("dashboardView").hidden = true;
    if ($("authView")) $("authView").hidden = false;
  }

  // ---------------------------------------------------------
  // LOAD CONFIGURATION AND INITIALIZE SUPABASE
  // ---------------------------------------------------------

  function loadConfigFile() {
    return new Promise((resolve, reject) => {
      if (window.AGU_CONFIG) {
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.src = CONFIG_FILE;
      script.onload = resolve;
      script.onerror = () => reject(
        new Error("Could not load config.js. Check that the file exists.")
      );

      document.head.appendChild(script);
    });
  }

  async function initializeSupabase() {
    await loadConfigFile();

    const config = window.AGU_CONFIG;

    if (!config?.SUPABASE_URL || !config?.SUPABASE_PUBLISHABLE_KEY) {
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

    const button = $("signupForm")?.querySelector('button[type="submit"]');
    setButtonLoading(button, true, "Creating account...");

    try {
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name
          }
        }
      });

      if (error) throw error;

      if (data.session) {
        currentUser = data.user;
        await enterDashboard();
      } else {
        showMessage(
          "signupMessage",
          "Account created. Check your email to confirm your account, then log in."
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
      showMessage("loginMessage", "Enter your email and password.", true);
      return;
    }

    const button = $("loginForm")?.querySelector('button[type="submit"]');
    setButtonLoading(button, true, "Logging in...");

    try {
      const { data, error } =
        await supabaseClient.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      currentUser = data.user;
      await enterDashboard();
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

    try {
      const { error } = await supabaseClient.auth.signOut();
      if (error) throw error;

      currentUser = null;
      showAuthentication();
      $("loginForm")?.reset();
      $("signupForm")?.reset();
      showLoginForm();
    } catch (error) {
      alert("Logout failed: " + error.message);
    }
  }

  // ---------------------------------------------------------
  // PROFILE AND CUSTOMER GREETING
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
  // ---------------------------------------------------------

  async function loadWallet() {
    if (!currentUser) return;

    try {
      const { data, error } =
        await supabaseClient.functions.invoke("wallet-overview");

      if (error) throw error;

      if (data?.success === false) {
        throw new Error(data.message || "Could not load wallet.");
      }

      const wallet = data?.wallet || data?.data?.wallet || data?.data || data;

      const balance =
        wallet?.balance ??
        wallet?.available_balance ??
        wallet?.wallet_balance ??
        0;

      if ($("walletBalance")) {
        $("walletBalance").textContent = formatMoney(balance, "NGN");
      }
    } catch (error) {
      console.error("Wallet loading error:", error);
      showMessage("transactionsMessage", "Wallet information could not be refreshed.", true);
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
    const service = String(transaction.service_type || "Transaction")
      .replace(/[_-]+/g, " ");

    return service.replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function transactionAmount(transaction) {
    const amount = Number(transaction.amount || 0);
    const currency = transaction.currency || "NGN";
    return formatMoney(amount, currency);
  }

  // ---------------------------------------------------------
  // RECENT TRANSACTIONS — LATEST THREE
  // ---------------------------------------------------------

  async function loadRecentTransactions() {
    if (!currentUser) return;

    const body = $("transactionsBody");
    if (!body) return;

    body.innerHTML =
      '<tr><td colspan="3" class="empty-cell">Loading transactions...</td></tr>';

    try {
      const { data, error } = await supabaseClient
        .from("transactions")
        .select("id,service_type,amount,currency,status,created_at")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(3);

      if (error) throw error;

      if (!data || data.length === 0) {
        body.innerHTML =
          '<tr><td colspan="3" class="empty-cell">No transactions yet.</td></tr>';
        return;
      }

      body.innerHTML = data.map((transaction) => `
        <tr>
          <td>${escapeHTML(transactionDescription(transaction))}</td>
          <td>${escapeHTML(transactionAmount(transaction))}</td>
          <td>${statusHTML(transaction.status)}</td>
        </tr>
      `).join("");

    } catch (error) {
      console.error("Recent transactions error:", error);
      body.innerHTML =
        '<tr><td colspan="3" class="empty-cell">Could not load transactions.</td></tr>';
    }
  }

  // ---------------------------------------------------------
  // COMPLETE TRANSACTION HISTORY
  // Customer sees customer_reference only.
  // Never display the original Paystack reference.
  // ---------------------------------------------------------

  async function loadTransactionHistory() {
    if (!currentUser || isLoadingHistory) return;

    const body = $("allTransactionsBody");
    if (!body) return;

    isLoadingHistory = true;

    body.innerHTML =
      '<tr><td colspan="5" class="empty-cell">Loading history...</td></tr>';

    const from = (historyPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    try {
      const { data, error, count } = await supabaseClient
        .from("transactions")
        .select(
          "id,customer_reference,service_type,amount,currency,status,created_at",
          { count: "exact" }
        )
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .range(from, to);

      if (error) throw error;

      const transactions = data || [];

      historyHasNext = count !== null
        ? to + 1 < count
        : transactions.length === PAGE_SIZE;

      if (transactions.length === 0) {
        body.innerHTML =
          '<tr><td colspan="5" class="empty-cell">No transactions found.</td></tr>';
      } else {
        body.innerHTML = transactions.map((transaction) => {
          const customerReference = transaction.customer_reference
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

      if ($("historyPageLabel")) {
        $("historyPageLabel").textContent = `Page ${historyPage}`;
      }

      if ($("historyPrevBtn")) {
        $("historyPrevBtn").disabled = historyPage <= 1;
      }

      if ($("historyNextBtn")) {
        $("historyNextBtn").disabled = !historyHasNext;
      }

      showMessage("historyMessage", "");

    } catch (error) {
      console.error("Transaction history error:", error);

      body.innerHTML =
        '<tr><td colspan="5" class="empty-cell">Could not load transaction history.</td></tr>';

      showMessage("historyMessage", error.message, true);
    } finally {
      isLoadingHistory = false;
    }
  }

  // ---------------------------------------------------------
  // HISTORY PAGINATION
  // ---------------------------------------------------------

  function previousHistoryPage() {
    if (historyPage <= 1) return;

    historyPage -= 1;
    loadTransactionHistory();
  }

  function nextHistoryPage() {
    if (!historyHasNext) return;

    historyPage += 1;
    loadTransactionHistory();
  }

  function openHistoryScreen() {
    historyPage = 1;
    loadTransactionHistory();
  }

  // ---------------------------------------------------------
  // WALLET FUNDING MODAL
  // ---------------------------------------------------------

  function openFundingModal() {
    if ($("fundingOverlay")) $("fundingOverlay").hidden = false;
    showMessage("fundingMessage", "");
  }

  function closeFundingModal() {
    if ($("fundingOverlay")) $("fundingOverlay").hidden = true;
  }

  // ---------------------------------------------------------
  // PAYSTACK FUNDING INITIALIZATION
  // Uses the existing server-side Edge Function.
  // Do not expose secret keys in frontend code.
  // ---------------------------------------------------------

  async function initializeFunding() {
    if (!currentUser) {
      showMessage("fundingMessage", "Please log in first.", true);
      return;
    }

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
      const { data, error } = await supabaseClient.functions.invoke(
        "paystack-initialize",
        {
          body: {
            amount
          }
        }
      );

      if (error) throw error;

      if (!data || data.success === false) {
        throw new Error(data?.message || data?.error || "Payment initialization failed.");
      }

      const authorizationUrl =
        data.authorization_url ||
        data.data?.authorization_url;

      const reference =
        data.reference ||
        data.data?.reference;

      if (!authorizationUrl || !reference) {
        throw new Error("Payment provider response is incomplete.");
      }

      // Preserve the original Paystack reference for verification.
      sessionStorage.setItem(PENDING_REFERENCE_KEY, reference);

      window.location.assign(authorizationUrl);

    } catch (error) {
      console.error("Paystack initialization error:", error);
      showMessage("fundingMessage", error.message, true);
      setButtonLoading(button, false);
    }
  }

  // ---------------------------------------------------------
  // PAYSTACK RETURN VERIFICATION
  // A redirect alone is NOT proof of successful payment.
  // Verification happens through the server-side Edge Function.
  // ---------------------------------------------------------

  async function verifyReturnedPayment() {
    const params = new URLSearchParams(window.location.search);

    const returnedReference =
      params.get("reference") ||
      params.get("trxref");

    const savedReference =
      sessionStorage.getItem(PENDING_REFERENCE_KEY);

    const reference = returnedReference || savedReference;

    if (!reference) return;

    // Do not accept an unrelated reference from the URL.
    if (savedReference && returnedReference &&
        savedReference !== returnedReference) {
      console.error("Payment reference mismatch.");
      return;
    }

    // Only verify references in the expected AGU format.
    if (!/^AGU[a-f0-9]{32}$/.test(reference)) {
      console.error("Unexpected payment reference format.");
      return;
    }

    showMessage("fundingMessage", "Verifying your payment...");

    try {
      const { data, error } = await supabaseClient.functions.invoke(
        "paystack-verify",
        {
          body: {
            reference
          }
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

      // Remove payment query parameters from the address bar.
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );

      if (data.status === "success" || data.success === true) {
        alert("Payment verification completed. Your wallet is being refreshed.");
      } else {
        alert("Payment status: " + (data.status || "Pending"));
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
  // These categories remain planned until integrations
  // have been verified and enabled.
  // ---------------------------------------------------------

  const serviceInformation = {
    airtime: {
      title: "Airtime",
      message: "Airtime services are planned. This service is not yet available for customer purchases."
    },
    data: {
      title: "Mobile data",
      message: "Mobile data services are planned. This service is not yet available for customer purchases."
    },
    bills: {
      title: "Bill payments",
      message: "Bill payment services are planned. This service is not yet available for customer purchases."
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
  // DASHBOARD ENTRY
  // ---------------------------------------------------------

  async function enterDashboard() {
    showDashboard();

    await Promise.all([
      loadProfile(),
      loadWallet(),
      loadRecentTransactions()
    ]);

    await verifyReturnedPayment();
  }

  // ---------------------------------------------------------
  // EVENT LISTENERS
  // ---------------------------------------------------------

  function attachEventListeners() {
    $("loginTab")?.addEventListener("click", showLoginForm);
    $("signupTab")?.addEventListener("click", showSignupForm);

    $("loginForm")?.addEventListener("submit", handleLogin);
    $("signupForm")?.addEventListener("submit", handleSignup);

    $("logoutBtn")?.addEventListener("click", handleLogout);

    $("fundWalletBtn")?.addEventListener("click", openFundingModal);
    $("closeFundingBtn")?.addEventListener("click", closeFundingModal);
    $("confirmFundingBtn")?.addEventListener("click", initializeFunding);

    $("closeServiceBtn")?.addEventListener("click", closeServiceInformation);
    $("serviceModalOkBtn")?.addEventListener("click", closeServiceInformation);

    $("historyPrevBtn")?.addEventListener("click", previousHistoryPage);
    $("historyNextBtn")?.addEventListener("click", nextHistoryPage);

    $("servicesGrid")?.addEventListener("click", (event) => {
      const card = event.target.closest("[data-service]");
      if (!card) return;

      openServiceInformation(card.dataset.service);
    });

    window.addEventListener("agu:open-history", openHistoryScreen);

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
  // ---------------------------------------------------------

  function attachAuthListener() {
    supabaseClient.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        currentUser = session.user;

        if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
          // Avoid starting a second dashboard load during
          // the same sign-in flow.
          showDashboard();
        }
      } else if (event === "SIGNED_OUT") {
        currentUser = null;
        showAuthentication();
      }
    });
  }

  // ---------------------------------------------------------
  // START APPLICATION
  // ---------------------------------------------------------

  async function startApplication() {
    attachEventListeners();

    try {
      await initializeSupabase();

      attachAuthListener();

      const { data, error } = await supabaseClient.auth.getSession();

      if (error) throw error;

      if (data?.session?.user) {
        currentUser = data.session.user;
        await enterDashboard();
      } else {
        showAuthentication();
        showLoginForm();
      }

    } catch (error) {
      console.error("Application startup error:", error);

      showAuthentication();

      showMessage(
        "loginMessage",
        error.message || "The application could not start.",
        true
      );
    }

    // Register service worker if supported.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch((error) => {
        console.warn("Service worker registration failed:", error);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", startApplication);

})();
