// config.js - Конфигурация путей системы

// ==================== КОНФИГУРАЦИЯ ПУТЕЙ ====================
// Для локальной работы (файлы в той же папке):
const Config = {
    basePath: "./",
    modsPath: "./mods/",
    modsConfigFile: "mods.json"
};

// ==================== КОНФИГ ДЛЯ GITHUB PAGES ====================
/*
// Раскомментируйте и настройте для GitHub Pages:
const Config = {
    basePath: "https://ваш-логин.github.io/имя-репозитория/",
    modsPath: "https://ваш-логин.github.io/имя-репозитория/mods/",
    modsConfigFile: "https://ваш-логин.github.io/имя-репозитория/mods.json"
};
*/

// Экспортируем конфиг глобально
window.Config = Config;