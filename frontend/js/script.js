// ======================================
// SMARTCHEF — FRONTEND APPLICATION
// ======================================

const API_BASE_URL =
    window.location.protocol === "file:" ||
    ((window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") &&
        window.location.port !== "8080")
        ? "http://localhost:8080"
        : window.location.origin;

const TOKEN_KEY = "smartchef.authToken";
const USER_KEY = "smartchef.username";
const CHAT_STORAGE_KEY = "smartchef.chats.v2";
const SIDEBAR_STORAGE_KEY = "smartchef.sidebarCollapsed";
const RECOMMENDATIONS_DIRTY_KEY = "smartchef.recommendationsDirty";
const PREFERENCES_KEY = "smartchef.foodPreferences";
const LANGUAGE_STORAGE_KEY = "smartchef.language";

let activeGeneration = null;
let currentFoodPreferences = localStorage.getItem(PREFERENCES_KEY) || "";
let currentLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY) === "ru"
    ? "ru"
    : "en";

let authMode = "register";
let chats = loadChats();
let activeChatId = chats[0]?.id || null;
let activeRecipeCategory = "all";

let recommendedRecipes = [];
let favoriteRecipes = [];
let recipeHistory = [];

let recommendationsLoading = false;
let favoritesLoading = false;
let historyLoading = false;

let currentPage = "chat";

// ======================================
// DOM ELEMENTS
// ======================================

const $ = (id) => document.getElementById(id);

const sidebar = $("sidebar");
const sidebarToggle = $("sidebarToggle");
const mobileMenuButton = $("mobileMenuButton");

const chatView = $("chatView");
const recipesPage = $("recipesPage");
const favoritesPage = $("favoritesPage");

const newChatButton = $("newChatButton");
const recipesButton = $("recipesButton");
const favoritesButton = $("favoritesButton");
const settingsButton = $("settingsButton");

const chatHistory = $("chatHistory");
const chatSearchWrap = $("chatSearchWrap");
const chatSearchInput = $("chatSearchInput");
const toggleChatSearch = $("toggleChatSearch");

const openHistoryButton = $("openHistoryButton");
const historyModal = $("historyModal");
const closeHistoryModal = $("closeHistoryModal");
const historyModalSearch = $("historyModalSearch");
const allChatHistory = $("allChatHistory");

const welcomeBlock = $("welcomeBlock");
const messagesContainer = $("messages");
const chatForm = $("chatForm");
const messageInput = $("messageInput");
const sendButton = $("sendButton");
const cancelGenerationButton = $("cancelGenerationButton");

const refreshRecipesButton = $("refreshRecipesButton");
const recipesStatus = $("recipesStatus");
const recipesGrid = $("recipesGrid");

const recipeSearchInput = $("recipeSearchInput");
const recipeTimeFilter = $("recipeTimeFilter");
const recipeDifficultyFilter = $("recipeDifficultyFilter");

const categoryFilterButtons =
    document.querySelectorAll(".recipe-category-button");

const refreshFavoritesButton = $("refreshFavoritesButton");
const favoritesStatus = $("favoritesStatus");
const favoritesGrid = $("favoritesGrid");

const openRecipeHistoryButton = $("openRecipeHistoryButton");
const recipeHistoryModal = $("recipeHistoryModal");
const closeRecipeHistoryModal = $("closeRecipeHistoryModal");
const recipeHistorySearch = $("recipeHistorySearch");
const recipeHistoryStatus = $("recipeHistoryStatus");
const recipeHistoryList = $("recipeHistoryList");

const accountButton = $("accountButton");
const accountName = $("accountName");
const accountStatus = $("accountStatus");
const userAvatar = $("userAvatar");

const accountModal = $("accountModal");
const closeAccountModal = $("closeAccountModal");
const displayNameInput = $("displayNameInput");
const authPasswordInput = $("authPasswordInput");
const authPreferencesInput = $("authPreferencesInput");

const authPasswordWrap = $("authPasswordWrap");
const authPreferencesWrap = $("authPreferencesWrap");

const saveAccountButton = $("saveAccountButton");
const switchAuthModeButton = $("switchAuthModeButton");
const logoutButton = $("logoutButton");

const accountModalTitle = $("accountModalTitle");
const accountModalDescription = $("accountModalDescription");
const modalAvatar = $("modalAvatar");
const accountError = $("accountError");

const sidebarInfoModal = $("sidebarInfoModal");
const closeSidebarInfo = $("closeSidebarInfo");
const sidebarInfoTitle = $("sidebarInfoTitle");
const sidebarInfoText = $("sidebarInfoText");
const sidebarOverlay = $("sidebarOverlay");

const recipeDetailsModal = $("recipeDetailsModal");
const recipeDetailsContent = $("recipeDetailsContent");
const closeRecipeDetailsModal = $("closeRecipeDetailsModal");

const foodPreferencesInput = $("foodPreferencesInput");
const savePreferencesButton = $("savePreferencesButton");
const preferencesStatus = $("preferencesStatus");
const preferencesCounter = $("preferencesCounter");

// ======================================
// LOCALIZATION — ENGLISH / RUSSIAN
// ======================================

const RU = {
    "SmartChef — AI Cooking Assistant": "SmartChef — ИИ-помощник по приготовлению",
    "Collapse sidebar": "Свернуть боковую панель",
    "Expand sidebar": "Развернуть боковую панель",
    "Close sidebar": "Закрыть боковую панель",
    "Toggle sidebar": "Переключить боковую панель",
    "Open sidebar": "Открыть боковую панель",
    "Close navigation": "Закрыть навигацию",
    "New chat": "Новый чат",
    "Recipes": "Рецепты",
    "Favorite Recipes": "Избранное",
    "Settings": "Настройки",
    "Main navigation": "Основная навигация",
    "RECENT CHATS": "НЕДАВНИЕ ЧАТЫ",
    "Search chats": "Поиск чатов",
    "Search chats...": "Поиск чатов...",
    "Open history": "История чатов",
    "Guest": "Гость",
    "Not registered": "Не зарегистрирован",
    "Registered account": "Зарегистрированный аккаунт",
    "A little inspiration.": "Немного вдохновения.",
    "A delicious dinner.": "Вкусный ужин.",
    "Tell me what you have. I'll help you create something delicious.": "Расскажите, какие продукты у вас есть, — я помогу приготовить что-нибудь вкусное.",
    "What ingredients are in your fridge right now?": "Какие продукты сейчас есть в холодильнике?",
    "Message SmartChef": "Сообщение для SmartChef",
    "Send message": "Отправить сообщение",
    "Cancel generation": "Отменить генерацию",
    "Cancel": "Отмена",
    "SMARTCHEF": "SMARTCHEF",
    "YOU": "ВЫ",
    "Just now": "Только что",
    "DISCOVER SOMETHING DELICIOUS": "ОТКРОЙТЕ ЧТО-ТО ВКУСНОЕ",
    "Ideas inspired by the dishes you search for and save.": "Идеи на основе блюд, которые вы ищете и сохраняете.",
    "◷ Recipe History": "◷ История рецептов",
    "↻ Refresh": "↻ Обновить",
    "Search recommended recipes...": "Поиск рекомендованных рецептов...",
    "Filter by category": "Фильтр по категории",
    "All": "Все",
    "☀ Breakfast": "☀ Завтрак",
    "◉ Lunch": "◉ Обед",
    "◷ Dinner": "◷ Ужин",
    "♧ Vegetarian": "♧ Вегетарианские",
    "Filter by cooking time": "Фильтр по времени приготовления",
    "Any cooking time": "Любое время приготовления",
    "Under 15 min": "До 15 мин",
    "Under 30 min": "До 30 мин",
    "Under 60 min": "До 60 мин",
    "Filter by difficulty": "Фильтр по сложности",
    "Any difficulty": "Любая сложность",
    "Easy": "Легко",
    "Medium": "Средне",
    "Hard": "Сложно",
    "Not specified": "Не указано",
    "YOUR PERSONAL COLLECTION": "ВАША ЛИЧНАЯ КОЛЛЕКЦИЯ",
    "Recipes you have saved for later.": "Рецепты, которые вы сохранили на потом.",
    "Create your account": "Создать аккаунт",
    "Register to start using SmartChef AI.": "Зарегистрируйтесь, чтобы начать пользоваться SmartChef AI.",
    "Username": "Имя пользователя",
    "Enter username": "Введите имя пользователя",
    "Password": "Пароль",
    "Enter password": "Введите пароль",
    "Food preferences (optional)": "Предпочтения в еде (необязательно)",
    "For example: Italian food, spicy dishes...": "Например: итальянская кухня, острые блюда...",
    "Register": "Зарегистрироваться",
    "Already have an account? Log in": "Уже есть аккаунт? Войти",
    "Welcome back": "С возвращением",
    "Log in to continue using SmartChef.": "Войдите, чтобы продолжить пользоваться SmartChef.",
    "Log in": "Войти",
    "Don't have an account? Register": "Нет аккаунта? Зарегистрироваться",
    "Your account": "Ваш аккаунт",
    "You are logged in to SmartChef.": "Вы вошли в SmartChef.",
    "Log out": "Выйти",
    "Close": "Закрыть",
    "Chat History": "История чатов",
    "Find and reopen your previous conversations.": "Найдите и откройте предыдущие разговоры.",
    "Search conversations...": "Поиск разговоров...",
    "No matching conversations.": "Совпадений не найдено.",
    "Your conversations will appear here.": "Здесь будут отображаться ваши разговоры.",
    "No conversations found.": "Разговоры не найдены.",
    "Chat options": "Действия с чатом",
    "★ Remove from favorites": "★ Убрать из избранного",
    "☆ Add to favorites": "☆ Добавить в избранное",
    "Unpin chat": "Открепить чат",
    "📌 Pin to top": "📌 Закрепить сверху",
    "✎ Rename chat": "✎ Переименовать чат",
    "✕ Delete chat": "✕ Удалить чат",
    "Enter a new chat name:": "Введите новое название чата:",
    "Chat name cannot be empty.": "Название чата не может быть пустым.",
    "YOUR PREVIOUS CREATIONS": "ВАШИ ПРЕДЫДУЩИЕ РЕЦЕПТЫ",
    "Recipe History": "История рецептов",
    "Recipes generated in your SmartChef chats.": "Рецепты, созданные в чатах SmartChef.",
    "Search your recipes...": "Поиск рецептов...",
    "Loading your recipe history...": "Загрузка истории рецептов...",
    "Loading recipes generated in your chats...": "Загрузка рецептов из ваших чатов...",
    "Your generated recipes will appear here after you use SmartChef chat.": "Созданные вами рецепты будут появляться здесь.",
    "No recipes match your search.": "По вашему запросу рецепты не найдены.",
    "No recipes have been generated in your chats yet.": "Вы ещё не создавали рецепты в чатах.",
    "PERSONALIZED BY SMARTCHEF": "ПОДОБРАНО ДЛЯ ВАС SMARTCHEF",
    "Remove from favorites": "Убрать из избранного",
    "Add to favorites": "Добавить в избранное",
    "Cooking time": "Время приготовления",
    "Calories": "Калории",
    "Difficulty": "Сложность",
    "Ingredients": "Ингредиенты",
    "Ingredients are not available.": "Ингредиенты не указаны.",
    "Picked based on your food interests": "Подобрано с учётом ваших предпочтений",
    "A SmartChef suggestion": "Рекомендация SmartChef",
    "View cooking steps": "Показать шаги приготовления",
    "Hide cooking steps": "Скрыть шаги приготовления",
    "View full recipe": "Посмотреть полный рецепт",
    "Untitled recipe": "Рецепт без названия",
    "Log in to see your personalized recipe recommendations.": "Войдите, чтобы увидеть персональные рекомендации.",
    "SmartChef is preparing recipes based on your interests...": "SmartChef подбирает рецепты на основе ваших предпочтений...",
    "No recommendations yet. Try generating a recipe in chat or save a few favorites.": "Пока нет рекомендаций. Создайте рецепт в чате или добавьте несколько блюд в избранное.",
    "No recipes match your filters.": "По заданным фильтрам рецепты не найдены.",
    "Looking at your chats, saved recipes and food preferences...": "Анализирую ваши чаты, сохранённые рецепты и предпочтения...",
    "Recommendations based on the dishes you search for and save.": "Рекомендации на основе блюд, которые вы ищете и сохраняете.",
    "No recommendations available yet.": "Пока нет доступных рекомендаций.",
    "Finding...": "Поиск...",
    "Log in to view your favorite recipes.": "Войдите, чтобы просмотреть избранные рецепты.",
    "Loading your favorite recipes...": "Загрузка избранных рецептов...",
    "Loading saved recipes...": "Загрузка сохранённых рецептов...",
    "Your saved recipes will appear here. Use the heart on a recipe to add it to favorites.": "Здесь будут ваши сохранённые рецепты. Нажмите на сердечко, чтобы добавить блюдо в избранное.",
    "No favorite recipes yet.": "У вас пока нет избранных рецептов.",
    "Please register or log in to use SmartChef AI.": "Зарегистрируйтесь или войдите, чтобы использовать SmartChef AI.",
    "Please log in to use this feature.": "Войдите, чтобы использовать эту функцию.",
    "Please log in to view your recipe history.": "Войдите, чтобы просмотреть историю рецептов.",
    "Please log in to save favorite recipes.": "Войдите, чтобы сохранять избранные рецепты.",
    "Username and password are required.": "Необходимо указать имя пользователя и пароль.",
    "Please wait...": "Пожалуйста, подождите...",
    "The server did not return an authentication token.": "Сервер не вернул токен авторизации.",
    "Are you sure you want to log out?": "Вы действительно хотите выйти из аккаунта?",
    "Cannot connect to SmartChef server. Make sure the Go backend is running.": "Не удалось подключиться к серверу SmartChef. Убедитесь, что Go backend запущен.",
    "The AI returned an empty recipe.": "ИИ вернул пустой рецепт.",
    "Sorry, something went wrong while generating your recipe.": "Извините, при создании рецепта произошла ошибка.",
    "This recipe cannot be saved because it has no recipe ID.": "Невозможно сохранить рецепт: у него отсутствует ID.",
    "SmartChef is thinking...": "SmartChef думает...",
    "Generation cancelled. You can retry this request.": "Генерация отменена. Вы можете повторить запрос.",
    "Generation was interrupted. You can retry this request.": "Генерация прервана. Вы можете повторить запрос.",
    "Generation failed. You can try again.": "Не удалось создать рецепт. Попробуйте ещё раз.",
    "↻ Retry": "↻ Повторить",
    "Generating your recipe...": "Готовлю ваш рецепт...",
    "Recipe details": "Информация о рецепте",
    "Cooking instructions": "Способ приготовления",
    "No ingredients listed.": "Ингредиенты не указаны.",
    "No cooking steps available.": "Шаги приготовления не указаны.",
    "Manage your language and food preferences.": "Настройте язык интерфейса и пищевые предпочтения.",
    "Interface language": "Язык интерфейса",
    "Choose the language used across SmartChef.": "Выберите язык интерфейса SmartChef.",
    "Language saved.": "Язык сохранён.",
    "Food preferences": "Пищевые предпочтения",
    "Tell SmartChef what you like, avoid, or need.": "Расскажите SmartChef, что вам нравится, чего вы избегаете и что вам важно.",
    "Your preferences": "Ваши предпочтения",
    "For example: vegetarian meals, no peanuts, spicy food...": "Например: вегетарианские блюда, без арахиса, острая еда...",
    "Save preferences": "Сохранить предпочтения",
    "Log in to edit your food preferences.": "Войдите, чтобы изменить пищевые предпочтения.",
    "Loading your preferences...": "Загружаю ваши предпочтения...",
    "Preferences saved. Recommendations will use your updated preferences next time they refresh.": "Предпочтения сохранены. Они будут учтены при следующем обновлении рекомендаций.",
    "Could not load your preferences.": "Не удалось загрузить ваши предпочтения.",
    "Could not save your preferences.": "Не удалось сохранить ваши предпочтения.",
    "Preferences cannot be empty if you want to save them.": "Введите предпочтения перед сохранением или оставьте поле пустым, чтобы удалить прежние предпочтения.",
    "Mobile navigation open": "Мобильная навигация открыта"
};

function russianPlural(number, forms) {
    const n = Math.abs(number) % 100;
    const last = n % 10;
    if (n > 10 && n < 20) return forms[2];
    if (last > 1 && last < 5) return forms[1];
    if (last === 1) return forms[0];
    return forms[2];
}

function translateUiText(value) {
    if (typeof value !== "string" || currentLanguage !== "ru") return value;

    const leading = value.match(/^\s*/)?.[0] || "";
    const trailing = value.match(/\s*$/)?.[0] || "";
    const core = value.slice(leading.length, value.length - trailing.length);

    let translated = RU[core];
    if (!translated) {
        let match = core.match(/^(\d+)\s+(minute|minutes|hour|hours|day|days|month|months|year|years) ago$/);
        if (match) {
            const number = Number(match[1]);
            const unit = match[2].replace(/s$/, "");
            const forms = {
                minute: ["минута", "минуты", "минут"],
                hour: ["час", "часа", "часов"],
                day: ["день", "дня", "дней"],
                month: ["месяц", "месяца", "месяцев"],
                year: ["год", "года", "лет"]
            };
            translated = `${number} ${russianPlural(number, forms[unit])} назад`;
        }
    }
    if (!translated) {
        const time = core.match(/^(\d+)\s+min$/);
        if (time) translated = `${time[1]} мин`;
    }
    if (!translated) {
        const calories = core.match(/^(\d+)\s+kcal$/);
        if (calories) translated = `${calories[1]} ккал`;
    }
    if (!translated) {
        const saved = core.match(/^(\d+) saved recipes?\.$/);
        if (saved) translated = `Сохранено рецептов: ${saved[1]}.`;
    }
    if (!translated) {
        const history = core.match(/^(\d+) recipes generated in your chats\.$/);
        if (history) translated = `Создано рецептов в ваших чатах: ${history[1]}.`;
    }
    if (!translated) {
        const remove = core.match(/^Delete "(.+)"\?$/);
        if (remove) translated = `Удалить чат «${remove[1]}»?`;
    }
    return translated ? leading + translated + trailing : value;
}

RU["Saving..."] = "Сохранение...";
RU["0 / 1000"] = "0 / 1000";
RU["Settings"] = "Настройки";
RU["BREAKFAST"] = "ЗАВТРАК";
RU["LUNCH"] = "ОБЕД";
RU["DINNER"] = "УЖИН";
RU["VEGETARIAN"] = "ВЕГЕТАРИАНСКОЕ";

// The translator remembers the original English UI strings so switching
// back to English never leaves previously translated text behind.
const translatedTextNodes = new WeakMap();
const translatedAttributes = new WeakMap();
const contentThatMustNotBeTranslated = [
    ".message-bubble",
    ".history-title",
    ".recipe-card-title",
    ".recipe-card-description",
    ".recipe-card-ingredients li",
    ".recipe-instructions li",
    ".recipe-history-card h3",
    ".recipe-history-ingredients",
    ".recipe-detail-title",
    ".recipe-detail-description",
    ".recipe-detail-ingredient",
    ".recipe-detail-step"
].join(", ");

function translateTextNode(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest(contentThatMustNotBeTranslated)) return;

    const current = node.nodeValue;
    let state = translatedTextNodes.get(node);
    if (!state || current !== state.output) {
        state = { source: current, output: current };
    }

    const next = translateUiText(state.source);
    state.output = next;
    translatedTextNodes.set(node, state);
    if (current !== next) node.nodeValue = next;
}

function translateAttribute(element, name) {
    const current = element.getAttribute(name);
    if (current === null) return;

    let map = translatedAttributes.get(element);
    if (!map) {
        map = new Map();
        translatedAttributes.set(element, map);
    }

    let state = map.get(name);
    if (!state || current !== state.output) state = { source: current, output: current };

    const next = translateUiText(state.source);
    state.output = next;
    map.set(name, state);
    if (current !== next) element.setAttribute(name, next);
}

function translateSubtree(root) {
    if (root.nodeType === Node.TEXT_NODE) {
        translateTextNode(root);
        return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;

    if (root.nodeType === Node.ELEMENT_NODE) {
        ["placeholder", "title", "aria-label", "aria-description"].forEach((name) => {
            translateAttribute(root, name);
        });
        if (root.matches("script, style, textarea")) return;
    }
    Array.from(root.childNodes).forEach(translateSubtree);
}

function updateLanguageButtons() {
    const english = $("languageEnglishButton");
    const russian = $("languageRussianButton");
    if (!english || !russian) return;

    english.classList.toggle("active", currentLanguage === "en");
    russian.classList.toggle("active", currentLanguage === "ru");
    english.setAttribute("aria-pressed", String(currentLanguage === "en"));
    russian.setAttribute("aria-pressed", String(currentLanguage === "ru"));
}

function setLanguage(language) {
    if (language !== "en" && language !== "ru") return;

    currentLanguage = language;
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    document.documentElement.lang = language;
    document.title = translateUiText("SmartChef — AI Cooking Assistant");

    // Re-render dynamic UI from its English source strings, then translate it.
    render();
    if (!historyModal.hidden) renderAllHistory();
    if (currentPage === "recipes") renderRecipes();
    if (currentPage === "favorites") renderFavorites();
    if (!recipeHistoryModal.hidden) renderRecipeHistory();
    if (selectedRecipe && !recipeDetailsModal.hidden) openRecipeDetails(selectedRecipe);

    translateSubtree(document.body);
    updateLanguageButtons();

    const status = $("languageSavedStatus");
    if (status) {
        status.textContent = "Language saved.";
        translateSubtree(status);
    }
}

function initializeLocalization() {
    document.documentElement.lang = currentLanguage;
    document.title = translateUiText("SmartChef — AI Cooking Assistant");

    const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            if (mutation.type === "characterData") {
                translateTextNode(mutation.target);
            } else if (mutation.type === "attributes") {
                translateAttribute(mutation.target, mutation.attributeName);
            } else {
                mutation.addedNodes.forEach(translateSubtree);
            }
        }
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["placeholder", "title", "aria-label", "aria-description"]
    });

    translateSubtree(document.body);
    updateLanguageButtons();
}

// ======================================
// LOCAL STORAGE AND API
// ======================================

function getChatStorageKey() {
    const username = getUsername().trim().toLowerCase();
    if (!username || !getAuthToken()) return null;
    return `${CHAT_STORAGE_KEY}.${username}`;
}

function syncChatsForCurrentUser() {
    chats = loadChats();
    activeChatId = chats[0]?.id || null;
    if (chatSearchInput) chatSearchInput.value = "";
    if (historyModalSearch) historyModalSearch.value = "";
    render();
    if (historyModal && !historyModal.hidden) {
        renderAllHistory();
    }
}

function loadChats() {
    const storageKey = getChatStorageKey();
    if (!storageKey) return [];

    try {
        const saved = JSON.parse(
            localStorage.getItem(storageKey) || "[]"
        );

        if (!Array.isArray(saved)) return [];

        return saved
            .filter((chat) => chat && chat.id)
            .map((chat) => ({
                id: String(chat.id),
                title: String(chat.title || "New chat"),
                messages: Array.isArray(chat.messages)
                    ? chat.messages.map((message, index, allMessages) => {
                        if (!message || !message.isLoading) return message;
                        const previousMessage = allMessages[index - 1];
                        return {
                            ...message,
                            text: "Generation was interrupted. You can retry this request.",
                            isLoading: false,
                            canRetry: Boolean(message.retryText || previousMessage?.role === "user"),
                            retryText: message.retryText || previousMessage?.text || ""
                        };
                    })
                    : [],
                updatedAt: Number(chat.updatedAt) || Date.now(),
                isFavorite: Boolean(chat.isFavorite),
                isPinned: Boolean(chat.isPinned)
            }))
            .sort(sortChatOrder);

    } catch (error) {
        console.error("Could not load chat history:", error);
        return [];
    }
}

function sortChatOrder(a, b) {
    return (
        Number(b.isPinned) - Number(a.isPinned) ||
        b.updatedAt - a.updatedAt
    );
}

function sortChats() {
    chats.sort(sortChatOrder);
}

function saveChats() {
    const storageKey = getChatStorageKey();
    if (!storageKey) return;

    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(chats)
        );
    } catch (error) {
        console.error("Could not save chat history:", error);
    }
}

function getAuthToken() {
    return localStorage.getItem(TOKEN_KEY);
}

function getUsername() {
    return localStorage.getItem(USER_KEY) || "";
}

async function apiRequest(path, options = {}) {
    const headers = {
        "Content-Type": "application/json"
    };

    if (options.auth) {
        const token = getAuthToken();

        if (!token) {
            throw new Error("Please log in to use this feature.");
        }

        headers.Authorization = `Bearer ${token}`;
    }

    let response;

    try {
        response = await fetch(
            `${API_BASE_URL}${path}`,
            {
                method: options.method || "GET",
                headers,
                body: options.body === undefined
                    ? undefined
                    : JSON.stringify(options.body),
                signal: options.signal
            }
        );

    } catch (error) {
        if (error.name === "AbortError") {
            throw error;
        }
        throw new Error(
            "Cannot connect to SmartChef server. Make sure the Go backend is running."
        );
    }

    const responseText = await response.text();

    let data = {};

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            data = { error: responseText };
        }
    }

    if (!response.ok) {

        if (response.status === 401 && options.auth) {
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
            localStorage.removeItem(PREFERENCES_KEY);
            localStorage.removeItem(RECOMMENDATIONS_DIRTY_KEY);
            currentFoodPreferences = "";
            recommendedRecipes = [];
            favoriteRecipes = [];
            recipeHistory = [];
            updateAccountUI();
            syncChatsForCurrentUser();
        }

        throw new Error(
            data.error ||
            data.message ||
            `Server error: ${response.status}`
        );
    }

    return data;
}

function createId() {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function updateGenerationControls() {
    const busy = Boolean(activeGeneration);
    sendButton.hidden = busy;
    sendButton.disabled = busy;
    cancelGenerationButton.hidden = !busy;
    messageInput.disabled = busy;
    cancelGenerationButton.disabled = !busy;
}

function cancelCurrentGeneration() {
    if (!activeGeneration) return;

    const generation = activeGeneration;
    generation.cancelled = true;
    generation.assistantMessage.text = "Generation cancelled. You can retry this request.";
    generation.assistantMessage.isLoading = false;
    generation.assistantMessage.canRetry = true;

    // Abort the browser request. The Go handler must also propagate request
    // cancellation to Gemini for upstream processing to stop immediately.
    generation.controller.abort();
    activeGeneration = null;

    updateGenerationControls();
    saveChats();
    refreshChatHistory();
    renderMessages();
    messageInput.focus();
}

function getInitial(name) {
    return String(name || "G")
        .trim()
        .charAt(0)
        .toUpperCase() || "G";
}

// ======================================
// ACCOUNT
// ======================================

function updateAccountUI() {
    const username = getUsername();

    const loggedIn = Boolean(
        username && getAuthToken()
    );

    const initial = loggedIn
        ? getInitial(username)
        : "G";

    accountName.textContent = loggedIn
        ? username
        : "Guest";

    accountStatus.textContent = loggedIn
        ? "Registered account"
        : "Not registered";

    userAvatar.textContent = initial;
    modalAvatar.textContent = initial;
}

function setAuthMode(mode) {
    authMode = mode;
    accountError.hidden = true;
    authPasswordInput.value = "";

    if (mode === "register") {

        accountModalTitle.textContent = "Create your account";

        accountModalDescription.textContent =
            "Register to start using SmartChef AI.";

        saveAccountButton.textContent = "Register";

        authPreferencesWrap.hidden = false;

        switchAuthModeButton.textContent =
            "Already have an account? Log in";

    } else {

        accountModalTitle.textContent = "Welcome back";

        accountModalDescription.textContent =
            "Log in to continue using SmartChef.";

        saveAccountButton.textContent = "Log in";

        authPreferencesWrap.hidden = true;

        switchAuthModeButton.textContent =
            "Don't have an account? Register";
    }
}

function openAccountModal(message = "") {
    const username = getUsername();

    const loggedIn = Boolean(
        username && getAuthToken()
    );

    accountError.hidden = !message;
    accountError.textContent = message;

    if (loggedIn) {

        accountModalTitle.textContent = "Your account";

        accountModalDescription.textContent =
            "You are logged in to SmartChef.";

        displayNameInput.value = username;
        displayNameInput.readOnly = true;

        authPasswordWrap.hidden = true;
        authPreferencesWrap.hidden = true;

        saveAccountButton.hidden = true;
        switchAuthModeButton.hidden = true;

        logoutButton.hidden = false;

    } else {

        displayNameInput.readOnly = false;

        displayNameInput.value = "";
        authPasswordInput.value = "";
        authPreferencesInput.value = "";

        authPasswordWrap.hidden = false;
        authPreferencesWrap.hidden = false;

        saveAccountButton.hidden = false;
        switchAuthModeButton.hidden = false;

        logoutButton.hidden = true;

        setAuthMode("register");

        accountError.textContent = message;
        accountError.hidden = !message;
    }

    accountModal.hidden = false;

    if (!loggedIn) {
        displayNameInput.focus();
    }
}

function closeAccountModalWindow() {
    accountModal.hidden = true;
}

async function registerUser() {
    const username = displayNameInput.value.trim();
    const password = authPasswordInput.value;
    const preferences = authPreferencesInput.value.trim();

    if (!username || !password) {
        accountError.textContent =
            "Username and password are required.";

        accountError.hidden = false;
        return;
    }

    saveAccountButton.disabled = true;
    accountError.hidden = true;

    const originalLabel = authMode === "register"
        ? "Register"
        : "Log in";

    saveAccountButton.textContent = "Please wait...";

    try {

        if (authMode === "register") {

            await apiRequest("/api/register", {
                method: "POST",
                body: {
                    username,
                    password,
                    preferences
                }
            });

        }

        const loginData = await apiRequest(
            "/api/login",
            {
                method: "POST",
                body: {
                    username,
                    password
                }
            }
        );

        if (!loginData.token) {
            throw new Error(
                "The server did not return an authentication token."
            );
        }

        localStorage.setItem(TOKEN_KEY, loginData.token);
        localStorage.setItem(USER_KEY, username);
        currentFoodPreferences = authMode === "register" ? preferences : "";
        localStorage.setItem(PREFERENCES_KEY, currentFoodPreferences);

        updateAccountUI();
        closeAccountModalWindow();
        syncChatsForCurrentUser();

        if (currentPage === "recipes") {
            await loadRecommendations();
        }

        if (currentPage === "favorites") {
            await loadFavoriteRecipes();
        }

    } catch (error) {

        accountError.textContent = error.message;
        accountError.hidden = false;

    } finally {

        saveAccountButton.disabled = false;
        saveAccountButton.textContent = originalLabel;

    }
}

function logoutUser() {
    if (!window.confirm(translateUiText("Are you sure you want to log out?"))) {
        return;
    }

    if (activeGeneration) {
        activeGeneration.cancelled = true;
        activeGeneration.controller.abort();
        activeGeneration = null;
        updateGenerationControls();
    }

    // Если нужно удалять чаты аккаунта из localStorage навсегда при выходе,
    // просто раскомментируй две строки ниже:
    // const storageKey = getChatStorageKey();
    // if (storageKey) localStorage.removeItem(storageKey);

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(PREFERENCES_KEY);
    localStorage.removeItem(RECOMMENDATIONS_DIRTY_KEY);
    currentFoodPreferences = "";

    updateAccountUI();
    closeAccountModalWindow();
    historyModal.hidden = true;
    recipeHistoryModal.hidden = true;
    recipeDetailsModal.hidden = true;
    sidebarInfoModal.hidden = true;

    recommendedRecipes = [];
    favoriteRecipes = [];
    recipeHistory = [];

    syncChatsForCurrentUser();

    if (currentPage === "recipes") {
        renderRecipes();
    }

    if (currentPage === "favorites") {
        renderFavorites();
    }
}

// ======================================
// CHAT MANAGEMENT
// ======================================

function getActiveChat() {
    return chats.find(
        (chat) => chat.id === activeChatId
    ) || null;
}

function createNewChat() {
    activeChatId = null;

    showChatPage();

    messageInput.value = "";

    resizeInput();
    render();

    messageInput.focus();

    closeMobileSidebar();
}

function getFilteredChats(query = "") {
    const search = query.trim().toLowerCase();

    if (!search) return chats;

    return chats.filter((chat) => {

        const messages = chat.messages
            .map((message) => message.text || "")
            .join(" ");

        return `${chat.title} ${messages}`
            .toLowerCase()
            .includes(search);

    });
}

function formatLastUsed(timestamp) {
    const elapsed = Math.max(
        0,
        Date.now() - Number(timestamp || Date.now())
    );

    const minutes = Math.floor(elapsed / 60000);

    if (minutes < 1) return "Just now";

    if (minutes < 60) {
        return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    }

    const days = Math.floor(hours / 24);

    if (days < 30) {
        return `${days} ${days === 1 ? "day" : "days"} ago`;
    }

    const months = Math.floor(days / 30);

    if (months < 12) {
        return `${months} ${months === 1 ? "month" : "months"} ago`;
    }

    const years = Math.floor(months / 12);

    return `${years} ${years === 1 ? "year" : "years"} ago`;
}

function closeChatActionMenus(exceptMenu = null) {
    document.querySelectorAll(".chat-actions-menu").forEach((menu) => {
        if (menu !== exceptMenu) {
            menu.hidden = true;
        }
    });
}

function refreshChatHistory() {
    sortChats();
    saveChats();
    renderHistory();

    if (!historyModal.hidden) {
        renderAllHistory();
    }
}

function createHistoryItem(chat) {
    const row = document.createElement("div");
    row.className = "history-row";

    // CHAT BUTTON
    const chatButton = document.createElement("button");

    chatButton.type = "button";

    chatButton.className =
        "history-item" +
        (chat.id === activeChatId ? " active" : "");

    const icon = document.createElement("span");
    icon.className = "history-icon";
    icon.textContent = "◷";

    const info = document.createElement("span");
    info.className = "history-text";

    const titleLine = document.createElement("span");
    titleLine.className = "history-title-line";

    const title = document.createElement("span");
    title.className = "history-title";
    title.textContent = chat.title;

    const markers = document.createElement("span");
    markers.className = "history-markers";

    if (chat.isPinned) {
        markers.append(
            Object.assign(document.createElement("span"), {
                textContent: "📌"
            })
        );
    }

    if (chat.isFavorite) {
        markers.append(
            Object.assign(document.createElement("span"), {
                textContent: "★"
            })
        );
    }

    titleLine.append(title, markers);

    const lastUsed = document.createElement("small");
    lastUsed.className = "history-last-used";
    lastUsed.textContent = formatLastUsed(chat.updatedAt);

    info.append(titleLine, lastUsed);

    chatButton.append(icon, info);

    chatButton.addEventListener("click", () => {

        activeChatId = chat.id;
        chat.updatedAt = Date.now();

        historyModal.hidden = true;

        showChatPage();

        refreshChatHistory();
        renderMessages();

        closeMobileSidebar();

    });

    // ACTIONS
    const actions = document.createElement("div");
    actions.className = "history-actions";

    const moreButton = document.createElement("button");
    moreButton.type = "button";
    moreButton.className = "chat-more-button";
    moreButton.textContent = "⋯";
    moreButton.title = "Chat options";
    moreButton.setAttribute("aria-label", "Chat options");

    const menu = document.createElement("div");
    menu.className = "chat-actions-menu";
    menu.hidden = true;

    function addAction(label, className, callback) {
        const button = document.createElement("button");

        button.type = "button";
        button.className =
            `chat-action-item ${className || ""}`;

        button.textContent = label;

        button.addEventListener("click", (event) => {
            event.stopPropagation();
            closeChatActionMenus();
            callback();
        });

        menu.append(button);
    }

    // FAVORITE CHAT
    addAction(
        chat.isFavorite
            ? "★ Remove from favorites"
            : "☆ Add to favorites",
        "favorite-action",
        () => {
            chat.isFavorite = !chat.isFavorite;
            refreshChatHistory();
        }
    );

    // PIN CHAT
    addAction(
        chat.isPinned
            ? "Unpin chat"
            : "📌 Pin to top",
        "pin-action",
        () => {
            chat.isPinned = !chat.isPinned;
            refreshChatHistory();
        }
    );

    // RENAME CHAT
    addAction(
        "✎ Rename chat",
        "rename-action",
        () => {

            const newTitle = window.prompt(
                translateUiText("Enter a new chat name:"),
                chat.title
            );

            if (newTitle === null) return;

            const cleanTitle = newTitle.trim();

            if (!cleanTitle) {
                window.alert(translateUiText("Chat name cannot be empty."));
                return;
            }

            chat.title = cleanTitle.slice(0, 60);

            refreshChatHistory();
        }
    );

    // DELETE CHAT
    addAction(
        "✕ Delete chat",
        "delete-action",
        () => {

            if (!window.confirm(translateUiText(`Delete "${chat.title}"?`))) {
                return;
            }

            chats = chats.filter(
                (item) => item.id !== chat.id
            );

            if (activeChatId === chat.id) {
                activeChatId = null;
            }

            refreshChatHistory();
            renderMessages();
        }
    );

    moreButton.addEventListener("click", (event) => {

        event.stopPropagation();

        const shouldOpen = menu.hidden;

        closeChatActionMenus();

        menu.hidden = !shouldOpen;
    });

    actions.append(moreButton, menu);

    row.append(chatButton, actions);

    return row;
}

function renderHistory() {
    chatHistory.replaceChildren();

    const visibleChats = getFilteredChats(
        chatSearchInput.value
    ).slice(0, 5);

    if (visibleChats.length === 0) {

        const empty = document.createElement("p");

        empty.className = "empty-history";

        empty.textContent = chats.length
            ? "No matching conversations."
            : "Your conversations will appear here.";

        chatHistory.append(empty);

        return;
    }

    visibleChats.forEach((chat) => {
        chatHistory.append(createHistoryItem(chat));
    });
}

function renderAllHistory() {
    allChatHistory.replaceChildren();

    const visibleChats = getFilteredChats(
        historyModalSearch.value
    );

    if (visibleChats.length === 0) {

        const empty = document.createElement("p");

        empty.className = "history-empty";
        empty.textContent = "No conversations found.";

        allChatHistory.append(empty);

        return;
    }

    visibleChats.forEach((chat) => {
        allChatHistory.append(createHistoryItem(chat));
    });
}

function appendInlineMarkdown(parent, source) {
    const pattern = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(source)) !== null) {
        if (match.index > lastIndex) {
            parent.append(document.createTextNode(source.slice(lastIndex, match.index)));
        }

        const token = match[0];
        if (token.startsWith("**")) {
            const strong = document.createElement("strong");
            strong.textContent = token.slice(2, -2);
            parent.append(strong);
        } else if (token.startsWith("*")) {
            const emphasis = document.createElement("em");
            emphasis.textContent = token.slice(1, -1);
            parent.append(emphasis);
        } else if (token.startsWith("`")) {
            const code = document.createElement("code");
            code.textContent = token.slice(1, -1);
            parent.append(code);
        } else {
            const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
            if (linkMatch) {
                const link = document.createElement("a");
                link.textContent = linkMatch[1];
                link.href = linkMatch[2];
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                parent.append(link);
            }
        }
        lastIndex = pattern.lastIndex;
    }

    if (lastIndex < source.length) {
        parent.append(document.createTextNode(source.slice(lastIndex)));
    }
}

function appendMarkdownParagraph(container, lines) {
    const paragraph = document.createElement("p");
    lines.forEach((line, index) => {
        if (index > 0) paragraph.append(document.createElement("br"));
        appendInlineMarkdown(paragraph, line);
    });
    container.append(paragraph);
}

function renderMarkdown(container, markdown) {
    container.replaceChildren();
    const lines = String(markdown || "").replace(/\r/g, "").split("\n");
    let paragraphLines = [];
    let list = null;
    let listType = "";
    let codeLines = [];
    let inCode = false;

    const flushParagraph = () => {
        if (paragraphLines.length) appendMarkdownParagraph(container, paragraphLines);
        paragraphLines = [];
    };

    const flushList = () => {
        if (list) container.append(list);
        list = null;
        listType = "";
    };

    for (const line of lines) {
        if (line.trim().startsWith("```")) {
            flushParagraph();
            flushList();

            if (inCode) {
                const pre = document.createElement("pre");
                const code = document.createElement("code");
                code.textContent = codeLines.join("\n");
                pre.append(code);
                container.append(pre);
                codeLines = [];
                inCode = false;
            } else {
                inCode = true;
            }
            continue;
        }

        if (inCode) {
            codeLines.push(line);
            continue;
        }

        if (!line.trim()) {
            flushParagraph();
            flushList();
            continue;
        }

        const heading = line.match(/^(#{1,4})\s+(.+)$/);
        if (heading) {
            flushParagraph();
            flushList();

            const tag = `h${Math.min(heading[1].length + 2, 6)}`;
            const element = document.createElement(tag);
            appendInlineMarkdown(element, heading[2]);
            container.append(element);
            continue;
        }

        if (/^\s*(---|___|\*\*\*)\s*$/.test(line)) {
            flushParagraph();
            flushList();
            container.append(document.createElement("hr"));
            continue;
        }

        const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
        const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);

        if (unordered || ordered) {
            flushParagraph();

            const nextType = unordered ? "ul" : "ol";
            if (!list || listType !== nextType) {
                flushList();
                list = document.createElement(nextType);
                listType = nextType;
            }

            const item = document.createElement("li");
            appendInlineMarkdown(item, (unordered || ordered)[1]);
            list.append(item);
            continue;
        }

        if (list) flushList();

        const quote = line.match(/^\s*&gt;\s*(.*)$/) || line.match(/^\s*>\s*(.*)$/);
        if (quote) {
            flushParagraph();
            flushList();

            const blockquote = document.createElement("blockquote");
            appendInlineMarkdown(blockquote, quote[1]);
            container.append(blockquote);
            continue;
        }

        paragraphLines.push(line);
    }

    if (inCode) {
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        code.textContent = codeLines.join("\n");
        pre.append(code);
        container.append(pre);
    }

    flushParagraph();
    flushList();
}

function createMessageElement(message, chatId) {
    const wrapper = document.createElement("article");
    wrapper.className =
        `message ${message.role}` +
        (message.isLoading ? " message-loading" : "");

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = message.role === "assistant"
        ? "✳"
        : getInitial(getUsername());

    const content = document.createElement("div");
    content.className = "message-content";

    const author = document.createElement("div");
    author.className = "message-author";
    author.textContent = message.role === "assistant"
        ? "SMARTCHEF"
        : (getUsername() || "YOU").toUpperCase();

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    if (message.role === "assistant" && !message.isLoading) {
        renderMarkdown(bubble, message.text);
    } else {
        bubble.textContent = message.isLoading
            ? translateUiText(message.text)
            : message.text;
    }

    content.append(author, bubble);

    if (message.role === "assistant" && message.canRetry && message.retryText) {
        const actions = document.createElement("div");
        actions.className = "message-actions";

        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "message-retry-button";
        retry.textContent = "↻ Retry";

        retry.addEventListener("click", () => {
            sendMessage(message.retryText, {
                retryMessage: message,
                chatId
            });
        });

        actions.append(retry);
        content.append(actions);
    }

    wrapper.append(avatar, content);
    return wrapper;
}

function renderMessages() {
    messagesContainer.replaceChildren();

    const chat = getActiveChat();

    const hasMessages = Boolean(
        chat && chat.messages.length
    );

    welcomeBlock.hidden = hasMessages;

    if (chat) {
        chat.messages.forEach((message) => {
            messagesContainer.append(
                createMessageElement(message, chat.id)
            );
        });
    }

    messagesContainer.scrollTop =
        messagesContainer.scrollHeight;
}

function render() {
    renderHistory();
    renderMessages();
}

// ======================================
// CHAT REQUESTS
// ======================================

function buildRecipeRequest(text) {
    const cleanText = text.trim();

    const dishMatch = cleanText.match(
        /^(?:recipe for|how to make|make me|cook|приготовь|рецепт)\s+(.+)$/i
    );

    if (dishMatch) {
        return {
            mode: "dish_name",
            dish_name: dishMatch[1].trim()
        };
    }

    const normalized = cleanText.replace(
        /^(?:i have|ingredients:|у меня есть|ингредиенты:)\s*/i,
        ""
    );

    const ingredients = normalized
        .split(/[,;\n]+/)
        .map((item) => item.trim())
        .filter(Boolean);

    return {
        mode: "ingredients",
        ingredients: ingredients.length
            ? ingredients
            : [normalized]
    };
}

async function sendMessage(text, options = {}) {
    const cleanText = String(text || "").trim();
    if (!cleanText || activeGeneration) return;

    if (!getAuthToken()) {
        openAccountModal("Please register or log in to use SmartChef AI.");
        return;
    }

    const retryTarget = options.retryMessage || null;
    let chat = retryTarget
        ? chats.find((item) => item.id === options.chatId)
        : getActiveChat();

    if (retryTarget && !chat) return;

    if (!chat) {
        chat = {
            id: createId(),
            title: cleanText.slice(0, 32),
            messages: [],
            updatedAt: Date.now(),
            isFavorite: false,
            isPinned: false
        };

        chats.unshift(chat);
        activeChatId = chat.id;
    }

    let assistantMessage = retryTarget;

    if (retryTarget) {
        assistantMessage.text = "SmartChef is thinking...";
        assistantMessage.isLoading = true;
        assistantMessage.canRetry = false;
        assistantMessage.retryText = cleanText;
    } else {
        if (chat.messages.length === 0) {
            chat.title = cleanText.length > 32
                ? `${cleanText.slice(0, 32)}...`
                : cleanText;
        }

        chat.messages.push({
            role: "user",
            text: cleanText
        });
    }

    if (!assistantMessage) {
        assistantMessage = {
            role: "assistant",
            text: "SmartChef is thinking...",
            isLoading: true,
            canRetry: false,
            retryText: cleanText
        };

        chat.messages.push(assistantMessage);
    }

    chat.updatedAt = Date.now();
    sortChats();
    saveChats();
    refreshChatHistory();
    renderMessages();

    messageInput.value = "";
    resizeInput();

    const generation = {
        controller: new AbortController(),
        chatId: chat.id,
        assistantMessage,
        prompt: cleanText,
        cancelled: false
    };

    activeGeneration = generation;
    updateGenerationControls();

    try {
        const response = await apiRequest("/api/recipes/generate", {
            method: "POST",
            auth: true,
            body: buildRecipeRequest(cleanText),
            signal: generation.controller.signal
        });

        if (generation.cancelled) return;

        if (
            typeof response.recipe !== "string" ||
            !response.recipe.trim()
        ) {
            throw new Error("The AI returned an empty recipe.");
        }

        assistantMessage.text = response.recipe;
        assistantMessage.canRetry = false;
        assistantMessage.isLoading = false;

    } catch (error) {
        if (generation.cancelled || error.name === "AbortError") return;

        console.error("SmartChef API error:", error);

        assistantMessage.text =
            "Sorry, something went wrong while generating your recipe.\n\n" +
            error.message;

        assistantMessage.isLoading = false;
        assistantMessage.canRetry = true;
        assistantMessage.retryText = cleanText;

    } finally {
        if (activeGeneration === generation) {
            activeGeneration = null;
        }

        updateGenerationControls();

        if (!generation.cancelled && getAuthToken()) {
            chat.updatedAt = Date.now();
            sortChats();
            saveChats();
            refreshChatHistory();
            renderMessages();
        }

        if (!activeGeneration) {
            messageInput.focus();
        }
    }
}

function resizeInput() {
    messageInput.style.height = "auto";

    messageInput.style.height =
        `${Math.min(messageInput.scrollHeight, 140)}px`;
}

// ======================================
// RECIPE DATA AND CARD RENDERING
// ======================================

function normalizeRecipe(recipe) {
    const ingredients = Array.isArray(recipe.ingredients)
        ? recipe.ingredients
        : [];

    const instructions = Array.isArray(recipe.instructions)
        ? recipe.instructions
        : [];

    const minutes =
        Number(recipe.prep_time_minutes) || 0;

    const calories =
        Number(recipe.calories) || 0;

    return {
        ...recipe,

        id: Number(recipe.id),

        title: recipe.title || "Untitled recipe",

        description: recipe.description || "",

        category: String(
            recipe.category || "dinner"
        ).toLowerCase(),

        ingredients,
        instructions,

        minutes,
        calories,

        difficulty: String(
            recipe.difficulty || "Not specified"
        ).trim(),

        image_url: recipe.image_url || "",

        is_favorite: Boolean(recipe.is_favorite)
    };
}

function isVegetarian(recipe) {
    if (recipe.category === "vegetarian") {
        return true;
    }

    const ingredientsText = (
        recipe.ingredients || []
    ).join(" ").toLowerCase();

    return !/(chicken|beef|pork|lamb|fish|shrimp|seafood|bacon|ham|куриц|говядин|свинин|баранин|рыб|кревет|бекон)/i
        .test(ingredientsText);
}

function formatDifficulty(value) {
    const raw = String(value || "Not specified").trim();
    const lower = raw.toLowerCase();

    const known = {
        easy: "Easy",
        medium: "Medium",
        hard: "Hard"
    };

    return known[lower] || raw;
}

function formatRecipeCategory(category) {
    const value = String(category || "dinner").toLowerCase();

    const labels = {
        breakfast: "BREAKFAST",
        lunch: "LUNCH",
        dinner: "DINNER",
        vegetarian: "VEGETARIAN"
    };

    return labels[value] || value.toUpperCase();
}

function safeImageUrl(value) {
    try {
        const url = new URL(String(value || ""), window.location.href);
        return ["http:", "https:"].includes(url.protocol)
            ? url.href
            : "";
    } catch {
        return "";
    }
}

function createRecipeCard(recipe) {
    const card = document.createElement("article");
    card.className = "recipe-card";

    const media = document.createElement("div");
    media.className = "recipe-card-media";
    const imageUrl = safeImageUrl(recipe.image_url);

    if (imageUrl) {
        const image = document.createElement("img");
        image.src = imageUrl;
        image.alt = recipe.title;
        image.loading = "lazy";
        image.onerror = () => {
            image.remove();
            media.classList.add("image-unavailable");
            media.textContent = "♧";
        };
        media.append(image);
    } else {
        media.classList.add("image-unavailable");
        const symbol = document.createElement("span");
        symbol.textContent = "♧";
        symbol.setAttribute("aria-hidden", "true");
        media.append(symbol);
    }

    const content = document.createElement("div");
    content.className = "recipe-card-content";

    const topLine = document.createElement("div");
    topLine.className = "recipe-card-topline";

    const kicker = document.createElement("span");
    kicker.className = "recipe-card-kicker";
    kicker.textContent = formatRecipeCategory(recipe.category);

    const favoriteButton = document.createElement("button");
    favoriteButton.type = "button";
    favoriteButton.className = `recipe-favorite-button${recipe.is_favorite ? " is-favorite" : ""}`;
    favoriteButton.textContent = recipe.is_favorite ? "♥" : "♡";
    favoriteButton.title = recipe.is_favorite ? "Remove from favorites" : "Add to favorites";
    favoriteButton.setAttribute("aria-label", favoriteButton.title);
    favoriteButton.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleFavorite(recipe, favoriteButton);
    });
    topLine.append(kicker, favoriteButton);

    const title = document.createElement("h3");
    title.className = "recipe-card-title";
    title.textContent = recipe.title;

    const description = document.createElement("p");
    description.className = "recipe-card-description";
    description.textContent = recipe.description || "";

    const stats = document.createElement("div");
    stats.className = "recipe-card-stats";
    const statValues = [
        ["◷", recipe.minutes ? `${recipe.minutes} min` : "—", "Cooking time"],
        ["♨", recipe.calories ? `${recipe.calories} kcal` : "—", "Calories"],
        ["✦", formatDifficulty(recipe.difficulty), "Difficulty"]
    ];
    statValues.forEach(([icon, value, label]) => {
        const stat = document.createElement("div");
        stat.className = "recipe-card-stat";
        const caption = document.createElement("span");
        caption.className = "recipe-stat-label";
        caption.textContent = `${icon} ${label}`;
        const strong = document.createElement("strong");
        strong.textContent = value;
        stat.append(caption, strong);
        stats.append(stat);
    });

    const ingredientsBlock = document.createElement("div");
    ingredientsBlock.className = "recipe-card-ingredients";
    const ingredientsTitle = document.createElement("h4");
    ingredientsTitle.textContent = "Ingredients";
    const ingredientsList = document.createElement("ul");
    recipe.ingredients.slice(0, 4).forEach((ingredient) => {
        const item = document.createElement("li");
        item.textContent = ingredient;
        ingredientsList.append(item);
    });
    if (!recipe.ingredients.length) {
        const item = document.createElement("li");
        item.textContent = "Ingredients are not available.";
        ingredientsList.append(item);
    }
    ingredientsBlock.append(ingredientsTitle, ingredientsList);

    const footer = document.createElement("div");
    footer.className = "recipe-card-footer";
    const reason = document.createElement("span");
    reason.textContent = recipe.description
        ? "Picked based on your food interests"
        : "A SmartChef suggestion";
    footer.append(reason);

    const detailsButton = document.createElement("button");
    detailsButton.type = "button";
    detailsButton.className = "recipe-details-button";
    detailsButton.textContent = "View full recipe";
    detailsButton.addEventListener("click", () => openRecipeDetails(recipe));

    content.append(topLine, title, description, stats, ingredientsBlock, footer, detailsButton);
    card.append(media, content);
    return card;
}

function appendDetailStat(container, label, value, icon) {
    const item = document.createElement("div");
    item.className = "recipe-detail-stat";
    const caption = document.createElement("span");
    caption.textContent = `${icon} ${label}`;
    const strong = document.createElement("strong");
    strong.textContent = value || "—";
    item.append(caption, strong);
    container.append(item);
}

let selectedRecipe = null;

function openRecipeDetails(recipe) {
    selectedRecipe = recipe;
    recipeDetailsContent.replaceChildren();

    const header = document.createElement("div");
    header.className = "recipe-detail-header";
    const category = document.createElement("span");
    category.className = "recipe-card-kicker";
    category.textContent = formatRecipeCategory(recipe.category);
    header.append(category);

    const imageUrl = safeImageUrl(recipe.image_url);
    if (imageUrl) {
        const imageWrap = document.createElement("div");
        imageWrap.className = "recipe-detail-image";
        const image = document.createElement("img");
        image.src = imageUrl;
        image.alt = recipe.title;
        image.onerror = () => imageWrap.remove();
        imageWrap.append(image);
        recipeDetailsContent.append(header, imageWrap);
    } else {
        recipeDetailsContent.append(header);
    }

    const title = document.createElement("h2");
    title.id = "recipeDetailsTitle";
    title.className = "recipe-detail-title";
    title.textContent = recipe.title;

    const description = document.createElement("p");
    description.className = "recipe-detail-description";
    description.textContent = recipe.description || "";

    const stats = document.createElement("div");
    stats.className = "recipe-detail-stats";
    appendDetailStat(stats, "Cooking time", recipe.minutes ? `${recipe.minutes} min` : "—", "◷");
    appendDetailStat(stats, "Calories", recipe.calories ? `${recipe.calories} kcal` : "—", "♨");
    appendDetailStat(stats, "Difficulty", formatDifficulty(recipe.difficulty), "✦");

    const ingredientsSection = document.createElement("section");
    ingredientsSection.className = "recipe-detail-section";
    const ingredientsHeading = document.createElement("h3");
    ingredientsHeading.textContent = "Ingredients";
    const ingredientsList = document.createElement("ul");
    ingredientsList.className = "recipe-detail-ingredients";
    (recipe.ingredients || []).forEach((ingredient) => {
        const item = document.createElement("li");
        item.className = "recipe-detail-ingredient";
        item.textContent = ingredient;
        ingredientsList.append(item);
    });
    if (!recipe.ingredients?.length) {
        const item = document.createElement("li");
        item.textContent = "No ingredients listed.";
        ingredientsList.append(item);
    }
    ingredientsSection.append(ingredientsHeading, ingredientsList);

    const instructionsSection = document.createElement("section");
    instructionsSection.className = "recipe-detail-section";
    const instructionsHeading = document.createElement("h3");
    instructionsHeading.textContent = "Cooking instructions";
    const instructionsList = document.createElement("ol");
    instructionsList.className = "recipe-detail-instructions";
    (recipe.instructions || []).forEach((instruction) => {
        const item = document.createElement("li");
        item.className = "recipe-detail-step";
        item.textContent = instruction;
        instructionsList.append(item);
    });
    if (!recipe.instructions?.length) {
        const item = document.createElement("li");
        item.textContent = "No cooking steps available.";
        instructionsList.append(item);
    }
    instructionsSection.append(instructionsHeading, instructionsList);

    const footer = document.createElement("div");
    footer.className = "recipe-detail-footer";
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "primary-button";
    closeButton.textContent = "Close";
    closeButton.addEventListener("click", closeRecipeDetails);
    footer.append(closeButton);

    recipeDetailsContent.append(title, description, stats, ingredientsSection, instructionsSection, footer);
    recipeDetailsModal.hidden = false;
    translateSubtree(recipeDetailsModal);
}

function closeRecipeDetails() {
    recipeDetailsModal.hidden = true;
    selectedRecipe = null;
}

// Compact card used only in Recipe History.
function createRecipeHistoryCard(recipe) {
    const card = document.createElement("article");
    card.className = "recipe-history-card";

    const title = document.createElement("h3");
    title.textContent = recipe.title;

    const ingredientsHeading = document.createElement("h4");
    ingredientsHeading.textContent = "Ingredients";

    const ingredients = document.createElement("p");

    ingredients.className = "recipe-history-ingredients";

    ingredients.textContent = recipe.ingredients.length
        ? recipe.ingredients.join(", ")
        : "Not specified";

    const stats = document.createElement("div");
    stats.className = "recipe-history-stats";

    const values = [
        [
            "◷",
            recipe.minutes ? `${recipe.minutes} min` : "—",
            "Cooking time"
        ],
        [
            "✦",
            recipe.difficulty,
            "Difficulty"
        ],
        [
            "♨",
            recipe.calories ? `${recipe.calories} kcal` : "—",
            "Calories"
        ]
    ];

    values.forEach(([icon, value, label]) => {

        const item = document.createElement("div");
        item.className = "recipe-history-stat";

        const caption = document.createElement("span");
        caption.textContent = `${icon} ${label}`;

        const strong = document.createElement("strong");
        strong.textContent = value;

        item.append(caption, strong);
        stats.append(item);
    });

    card.append(
        title,
        ingredientsHeading,
        ingredients,
        stats
    );

    return card;
}

// ======================================
// RECIPE FILTERING AND RENDERING
// ======================================

function getFilteredRecipes(recipes) {
    const query = recipeSearchInput.value
        .trim()
        .toLowerCase();

    const timeLimit = recipeTimeFilter.value;
    const difficulty = recipeDifficultyFilter.value;

    return recipes.filter((recipe) => {

        const searchText = [
            recipe.title,
            recipe.description,
            ...recipe.ingredients
        ].join(" ").toLowerCase();

        const matchesSearch =
            searchText.includes(query);

        const matchesCategory =
            activeRecipeCategory === "all" ||
            (
                activeRecipeCategory === "vegetarian"
                    ? isVegetarian(recipe)
                    : recipe.category === activeRecipeCategory
            );

        const matchesTime =
            timeLimit === "all" ||
            (
                recipe.minutes > 0 &&
                recipe.minutes <= Number(timeLimit)
            );

        const matchesDifficulty =
            difficulty === "all" ||
            recipe.difficulty.toLowerCase() === difficulty;

        return (
            matchesSearch &&
            matchesCategory &&
            matchesTime &&
            matchesDifficulty
        );
    });
}

function renderRecipes() {
    recipesGrid.replaceChildren();

    if (!getAuthToken()) {
        showEmptyState(
            recipesGrid,
            "Log in to see your personalized recipe recommendations."
        );
        return;
    }

    if (recommendationsLoading) {
        showEmptyState(
            recipesGrid,
            "SmartChef is preparing recipes based on your interests..."
        );
        return;
    }

    if (!recommendedRecipes.length) {
        showEmptyState(
            recipesGrid,
            "No recommendations yet. Try generating a recipe in chat or save a few favorites."
        );
        return;
    }

    const filtered = getFilteredRecipes(recommendedRecipes);

    if (!filtered.length) {
        showEmptyState(
            recipesGrid,
            "No recipes match your filters."
        );
        return;
    }

    filtered.forEach((recipe) => {
        recipesGrid.append(createRecipeCard(recipe));
    });
}

function renderFavorites() {
    favoritesGrid.replaceChildren();

    if (!getAuthToken()) {
        showEmptyState(
            favoritesGrid,
            "Log in to view your favorite recipes."
        );
        return;
    }

    if (favoritesLoading) {
        showEmptyState(
            favoritesGrid,
            "Loading your favorite recipes..."
        );
        return;
    }

    if (!favoriteRecipes.length) {
        showEmptyState(
            favoritesGrid,
            "Your saved recipes will appear here. Use the heart on a recipe to add it to favorites."
        );
        return;
    }

    favoriteRecipes.forEach((recipe) => {
        favoritesGrid.append(createRecipeCard(recipe));
    });
}

function renderRecipeHistory() {
    recipeHistoryList.replaceChildren();

    if (historyLoading) {
        showEmptyState(
            recipeHistoryList,
            "Loading your recipe history..."
        );
        return;
    }

    const query = recipeHistorySearch.value
        .trim()
        .toLowerCase();

    const filtered = recipeHistory.filter((recipe) => {

        const text = `${recipe.title} ${recipe.ingredients.join(" ")}`
            .toLowerCase();

        return text.includes(query);
    });

    if (!filtered.length) {
        showEmptyState(
            recipeHistoryList,
            query
                ? "No recipes match your search."
                : "Your generated recipes will appear here after you use SmartChef chat."
        );
        return;
    }

    filtered.forEach((recipe) => {
        recipeHistoryList.append(
            createRecipeHistoryCard(recipe)
        );
    });
}

function showEmptyState(container, message) {
    const empty = document.createElement("p");

    empty.className = "empty-state";
    empty.textContent = message;

    container.append(empty);
}

async function loadRecommendations(refresh = false) {
    if (recommendationsLoading) return;

    if (!getAuthToken()) {

        recommendedRecipes = [];

        recipesStatus.textContent =
            "Log in to get personalized recommendations.";

        renderRecipes();

        return;
    }

    recommendationsLoading = true;

    refreshRecipesButton.disabled = true;
    refreshRecipesButton.textContent = "Finding...";

    recipesStatus.textContent =
        "Looking at your chats, saved recipes and food preferences...";

    renderRecipes();

    try {

        const query = refresh
            ? "?refresh=true"
            : "";

        const response = await apiRequest(
            `/api/recipes/recommendations${query}`,
            { auth: true }
        );

        recommendedRecipes = (
            response.recipes || []
        ).map(normalizeRecipe);

        localStorage.removeItem(RECOMMENDATIONS_DIRTY_KEY);

        recipesStatus.textContent = recommendedRecipes.length
            ? "Recommendations based on the dishes you search for and save."
            : "No recommendations available yet.";

    } catch (error) {

        console.error("Could not load recommendations:", error);

        recipesStatus.textContent = error.message;

        recommendedRecipes = [];

    } finally {

        recommendationsLoading = false;

        refreshRecipesButton.disabled = false;
        refreshRecipesButton.textContent = "↻ Refresh";

        renderRecipes();
    }
}

// ======================================
// LOAD FAVORITES
// ======================================

async function loadFavoriteRecipes() {
    if (favoritesLoading) return;

    if (!getAuthToken()) {

        favoriteRecipes = [];

        favoritesStatus.textContent =
            "Log in to view your favorite recipes.";

        renderFavorites();

        return;
    }

    favoritesLoading = true;

    favoritesStatus.textContent =
        "Loading saved recipes...";

    renderFavorites();

    try {

        const response = await apiRequest(
            "/api/favorites",
            { auth: true }
        );

        favoriteRecipes = (
            response.recipes || []
        ).map(normalizeRecipe);

        favoritesStatus.textContent = favoriteRecipes.length
            ? `${favoriteRecipes.length} saved ${favoriteRecipes.length === 1 ? "recipe" : "recipes"}.`
            : "No favorite recipes yet.";

    } catch (error) {

        console.error("Could not load favorites:", error);

        favoritesStatus.textContent = error.message;

        favoriteRecipes = [];

    } finally {

        favoritesLoading = false;

        renderFavorites();
    }
}

// ======================================
// LOAD RECIPE HISTORY
// ======================================

async function loadRecipeHistory() {
    if (historyLoading) return;

    if (!getAuthToken()) {

        recipeHistory = [];

        recipeHistoryStatus.textContent =
            "Log in to view your recipe history.";

        renderRecipeHistory();

        return;
    }

    historyLoading = true;

    recipeHistoryStatus.textContent =
        "Loading recipes generated in your chats...";

    renderRecipeHistory();

    try {

        const response = await apiRequest(
            "/api/recipes/history",
            { auth: true }
        );

        recipeHistory = (
            response.recipes || []
        ).map(normalizeRecipe);

        recipeHistoryStatus.textContent = recipeHistory.length
            ? `${recipeHistory.length} recipes generated in your chats.`
            : "No recipes have been generated in your chats yet.";

    } catch (error) {

        console.error("Could not load recipe history:", error);

        recipeHistoryStatus.textContent = error.message;

        recipeHistory = [];

    } finally {

        historyLoading = false;

        renderRecipeHistory();
    }
}

// ======================================
// FAVORITE TOGGLE
// ======================================

async function toggleFavorite(recipe, button) {
    if (!getAuthToken()) {
        openAccountModal(
            "Please log in to save favorite recipes."
        );
        return;
    }

    if (!recipe.id) {
        window.alert(translateUiText(
            "This recipe cannot be saved because it has no recipe ID."
        ));
        return;
    }

    button.disabled = true;

    try {

        if (recipe.is_favorite) {

            await apiRequest(
                `/api/favorites/${recipe.id}`,
                {
                    method: "DELETE",
                    auth: true
                }
            );

            recipe.is_favorite = false;

        } else {

            await apiRequest(
                "/api/favorites",
                {
                    method: "POST",
                    auth: true,
                    body: {
                        recipe_id: recipe.id
                    }
                }
            );

            recipe.is_favorite = true;
        }

        button.classList.toggle(
            "is-favorite",
            recipe.is_favorite
        );

        button.textContent = recipe.is_favorite
            ? "♥"
            : "♡";

        button.title = recipe.is_favorite
            ? "Remove from favorites"
            : "Add to favorites";

        button.setAttribute(
            "aria-label",
            button.title
        );

        // Mark recommendations as outdated.
        localStorage.setItem(
            RECOMMENDATIONS_DIRTY_KEY,
            "true"
        );

        if (currentPage === "favorites") {

            await loadFavoriteRecipes();

        } else if (currentPage === "recipes") {

            await loadRecommendations(true);

        }

    } catch (error) {

        console.error("Could not update favorite:", error);

        window.alert(error.message);

    } finally {

        button.disabled = false;
    }
}

// ======================================
// PAGE NAVIGATION
// ======================================

function setActiveNavigation(page) {
    recipesButton.classList.toggle(
        "active",
        page === "recipes"
    );

    favoritesButton.classList.toggle(
        "active",
        page === "favorites"
    );

    settingsButton.classList.toggle(
        "active",
        page === "settings"
    );
}

function showChatPage() {
    currentPage = "chat";
    closeRecipeDetails();

    chatView.hidden = false;
    recipesPage.hidden = true;
    favoritesPage.hidden = true;

    setActiveNavigation("chat");

    closeMobileSidebar();
}

async function showRecipesPage() {
    currentPage = "recipes";
    closeRecipeDetails();

    chatView.hidden = true;
    recipesPage.hidden = false;
    favoritesPage.hidden = true;

    setActiveNavigation("recipes");

    closeMobileSidebar();

    renderRecipes();

    if (getAuthToken()) {

        const forceRefresh =
            localStorage.getItem(RECOMMENDATIONS_DIRTY_KEY) === "true";

        await loadRecommendations(forceRefresh);

    } else {

        renderRecipes();
    }
}

async function showFavoritesPage() {
    currentPage = "favorites";
    closeRecipeDetails();

    chatView.hidden = true;
    recipesPage.hidden = true;
    favoritesPage.hidden = false;

    setActiveNavigation("favorites");

    closeMobileSidebar();

    await loadFavoriteRecipes();
}

function openRecipeHistory() {
    if (!getAuthToken()) {
        openAccountModal(
            "Please log in to view your recipe history."
        );
        return;
    }

    recipeHistorySearch.value = "";

    recipeHistoryModal.hidden = false;

    loadRecipeHistory();
}

// ======================================
// SIDEBAR AND MODALS
// ======================================

function isMobile() {
    return window.matchMedia(
        "(max-width: 800px)"
    ).matches;
}

function updateSidebarToggle() {
    if (isMobile()) {

        sidebarToggle.textContent = "×";
        sidebarToggle.title = "Close sidebar";

        return;
    }

    const collapsed =
        sidebar.classList.contains("collapsed");

    sidebarToggle.textContent = collapsed
        ? "›"
        : "‹";

    sidebarToggle.title = collapsed
        ? "Expand sidebar"
        : "Collapse sidebar";
}

function syncSidebarState() {
    if (isMobile()) {

        sidebar.classList.remove("collapsed");

    } else {
        closeMobileSidebar();

        sidebar.classList.remove("open");
        sidebarOverlay.hidden = true;
        document.body.classList.remove("sidebar-open");
        mobileMenuButton.setAttribute("aria-expanded", "false");

        const saved =
            localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";

        sidebar.classList.toggle("collapsed", saved);
    }

    updateSidebarToggle();
}

function updatePreferencesCounter() {
    if (!preferencesCounter || !foodPreferencesInput) return;
    preferencesCounter.textContent = `${foodPreferencesInput.value.length} / 1000`;
}

function setPreferencesAccess(enabled) {
    foodPreferencesInput.disabled = !enabled;
    savePreferencesButton.disabled = !enabled;

    if (!enabled) {
        preferencesStatus.textContent =
            "Log in to edit your food preferences.";
    }
}

async function loadProfileForSettings() {
    const loggedIn = Boolean(getAuthToken());

    setPreferencesAccess(loggedIn);

    foodPreferencesInput.value = currentFoodPreferences;
    updatePreferencesCounter();

    if (!loggedIn) return;

    preferencesStatus.textContent = "Loading your preferences...";

    try {
        const profile = await apiRequest(
            "/api/profile",
            { auth: true }
        );

        currentFoodPreferences = String(
            profile.preferences || ""
        );

        localStorage.setItem(
            PREFERENCES_KEY,
            currentFoodPreferences
        );

        foodPreferencesInput.value = currentFoodPreferences;
        preferencesStatus.textContent = "";

        updatePreferencesCounter();

    } catch (error) {
        console.error(
            "Could not load profile preferences:",
            error
        );

        preferencesStatus.textContent =
            "Could not load your preferences.";
    }

    translateSubtree(sidebarInfoModal);
}

async function saveFoodPreferences() {
    if (!getAuthToken()) {
        preferencesStatus.textContent = "Log in to edit your food preferences.";
        return;
    }

    const preferences = foodPreferencesInput.value.trim();
    savePreferencesButton.disabled = true;
    preferencesStatus.textContent = "Saving...";

    try {
        const response = await apiRequest("/api/profile/preferences", {
            method: "PUT",
            auth: true,
            body: { preferences }
        });

        currentFoodPreferences = String(response.preferences ?? preferences);
        localStorage.setItem(PREFERENCES_KEY, currentFoodPreferences);
        localStorage.setItem(RECOMMENDATIONS_DIRTY_KEY, "true");
        foodPreferencesInput.value = currentFoodPreferences;
        preferencesStatus.textContent = "Preferences saved. Recommendations will use your updated preferences next time they refresh.";
        updatePreferencesCounter();

    } catch (error) {
        console.error("Could not save food preferences:", error);
        preferencesStatus.textContent =
            `${translateUiText("Could not save your preferences.")} ${error.message}`;

    } finally {
        savePreferencesButton.disabled = !getAuthToken();
        translateSubtree(sidebarInfoModal);
    }
}

function renderSettingsModal() {
    setActiveNavigation("settings");

    sidebarInfoTitle.textContent = "Settings";
    sidebarInfoText.textContent =
        "Manage your language and food preferences.";

    sidebarInfoModal.hidden = false;

    closeMobileSidebar();

    setPreferencesAccess(Boolean(getAuthToken()));
    loadProfileForSettings();

    updateLanguageButtons();
    translateSubtree(sidebarInfoModal);
}

// ======================================
// EVENT LISTENERS
// ======================================

// CHAT
messageInput.addEventListener("input", resizeInput);

messageInput.addEventListener("keydown", (event) => {

    if (
        event.key === "Enter" &&
        !event.shiftKey
    ) {
        event.preventDefault();
        chatForm.requestSubmit();
    }

});

chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(messageInput.value);
});

cancelGenerationButton.addEventListener(
    "click",
    cancelCurrentGeneration
);

newChatButton.addEventListener("click", createNewChat);

// NAVIGATION
recipesButton.addEventListener("click", showRecipesPage);
favoritesButton.addEventListener("click", showFavoritesPage);
settingsButton.addEventListener("click", renderSettingsModal);

$("languageEnglishButton").addEventListener(
    "click",
    () => setLanguage("en")
);

$("languageRussianButton").addEventListener(
    "click",
    () => setLanguage("ru")
);

foodPreferencesInput.addEventListener(
    "input",
    updatePreferencesCounter
);

savePreferencesButton.addEventListener(
    "click",
    saveFoodPreferences
);

// RECIPES
refreshRecipesButton.addEventListener(
    "click",
    () => loadRecommendations(true)
);

refreshFavoritesButton.addEventListener(
    "click",
    loadFavoriteRecipes
);

recipeSearchInput.addEventListener(
    "input",
    renderRecipes
);

recipeTimeFilter.addEventListener(
    "change",
    renderRecipes
);

recipeDifficultyFilter.addEventListener(
    "change",
    renderRecipes
);

categoryFilterButtons.forEach((button) => {

    button.addEventListener("click", () => {

        categoryFilterButtons.forEach((item) => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        activeRecipeCategory = button.dataset.category;

        renderRecipes();
    });

});

// RECIPE HISTORY
openRecipeHistoryButton.addEventListener(
    "click",
    openRecipeHistory
);

closeRecipeHistoryModal.addEventListener("click", () => {
    recipeHistoryModal.hidden = true;
});

recipeHistorySearch.addEventListener(
    "input",
    renderRecipeHistory
);

recipeHistoryModal.addEventListener("click", (event) => {
    if (event.target === recipeHistoryModal) {
        recipeHistoryModal.hidden = true;
    }
});

// ACCOUNT
accountButton.addEventListener(
    "click",
    () => {
        closeMobileSidebar();
        openAccountModal();
    }
);

closeAccountModal.addEventListener(
    "click",
    closeAccountModalWindow
);

saveAccountButton.addEventListener(
    "click",
    registerUser
);

logoutButton.addEventListener(
    "click",
    logoutUser
);

switchAuthModeButton.addEventListener("click", () => {
    setAuthMode(
        authMode === "register"
            ? "login"
            : "register"
    );
});

displayNameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        authPasswordInput.focus();
    }
});

authPasswordInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        registerUser();
    }
});

accountModal.addEventListener("click", (event) => {
    if (event.target === accountModal) {
        closeAccountModalWindow();
    }
});

// SIDEBAR
function openMobileSidebar() {
    if (!isMobile()) return;

    sidebar.classList.add("open");
    sidebarOverlay.hidden = false;

    mobileMenuButton.setAttribute(
        "aria-expanded",
        "true"
    );

    document.body.classList.add("sidebar-open");
}

function closeMobileSidebar() {
    sidebar.classList.remove("open");
    sidebarOverlay.hidden = true;

    mobileMenuButton.setAttribute(
        "aria-expanded",
        "false"
    );

    document.body.classList.remove("sidebar-open");
}

mobileMenuButton.addEventListener(
    "click",
    openMobileSidebar
);

sidebarOverlay.addEventListener(
    "click",
    closeMobileSidebar
);

sidebarToggle.addEventListener("click", () => {

    if (isMobile()) {
        closeMobileSidebar();
        return;
    }

    sidebar.classList.toggle("collapsed");

    localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        String(sidebar.classList.contains("collapsed"))
    );

    updateSidebarToggle();
});

window.addEventListener(
    "resize",
    syncSidebarState
);

// CHAT SEARCH
toggleChatSearch.addEventListener("click", () => {

    const opening = chatSearchWrap.hidden;

    chatSearchWrap.hidden = !opening;

    if (opening) {
        chatSearchInput.focus();
    } else {
        chatSearchInput.value = "";
        renderHistory();
    }
});

chatSearchInput.addEventListener(
    "input",
    renderHistory
);

// FULL CHAT HISTORY
openHistoryButton.addEventListener("click", () => {

    closeMobileSidebar();

    historyModalSearch.value = chatSearchInput.value;

    renderAllHistory();

    historyModal.hidden = false;

    historyModalSearch.focus();
});

closeHistoryModal.addEventListener("click", () => {
    historyModal.hidden = true;
});

historyModalSearch.addEventListener(
    "input",
    renderAllHistory
);

historyModal.addEventListener("click", (event) => {
    if (event.target === historyModal) {
        historyModal.hidden = true;
    }
});

// SETTINGS
closeSidebarInfo.addEventListener("click", () => {
    sidebarInfoModal.hidden = true;
    setActiveNavigation(currentPage);
});

closeRecipeDetailsModal.addEventListener(
    "click",
    closeRecipeDetails
);

recipeDetailsModal.addEventListener("click", (event) => {
    if (event.target === recipeDetailsModal) {
        closeRecipeDetails();
    }
});

sidebarInfoModal.addEventListener("click", (event) => {
    if (event.target === sidebarInfoModal) {
        sidebarInfoModal.hidden = true;
        setActiveNavigation(currentPage);
    }
});

// CLOSE MENUS WHEN CLICKING OUTSIDE
document.addEventListener("click", (event) => {
    if (!event.target.closest(".history-row")) {
        closeChatActionMenus();
    }
});

// CLOSE MODALS WITH ESCAPE
document.addEventListener("keydown", (event) => {

    if (event.key !== "Escape") return;

    accountModal.hidden = true;
    historyModal.hidden = true;
    recipeHistoryModal.hidden = true;
    recipeDetailsModal.hidden = true;
    sidebarInfoModal.hidden = true;

    closeMobileSidebar();
});

// ======================================
// INITIALIZE
// ======================================

initializeLocalization();
updateAccountUI();
syncSidebarState();
updateGenerationControls();
updatePreferencesCounter();
render();