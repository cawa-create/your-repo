// mod-manager.js - Система управления модами с саморегистрацией

const ModManager = (function() {
    // Приватные переменные
    let pixiApp = null;
    let loadedMods = new Map(); // id -> {config, scriptElement, instance, state}
    let modsConfig = [];
    let systemLog = [];
    let statsInterval = null;

    // DOM элементы
    let modsListElement = null;
    let systemLogElement = null;
    let canvasContainer = null;
    let canvasPlaceholder = null;
    
    // ==================== ПУБЛИЧНЫЕ МЕТОДЫ ====================
    
    const init = function() {
        logSystem("Инициализация системы модов...");
        
        // Получаем DOM элементы
        modsListElement = document.getElementById('mods-list');
        systemLogElement = document.getElementById('system-log');
        canvasContainer = document.getElementById('canvas-container');
        canvasPlaceholder = document.getElementById('canvas-placeholder');
        
        // Создаем Pixi приложение
        createPixiApp();
        
        // Загружаем конфигурацию модов
        loadModsConfig();
        
        // Запускаем обновление статистики
        startStatsUpdater();
        
        logSystem("Система модов инициализирована");
    };
    
    const loadModsConfig = function() {
        logSystem("Загрузка конфигурации модов...");
        
        // Показываем загрузку
        modsListElement.innerHTML = '<div class="loading">Загрузка конфигурации...</div>';
        
        // Загружаем JSON с модами
        fetch(Config.basePath + Config.modsConfigFile)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                modsConfig = data.mods || [];
                logSystem(`Загружено ${modsConfig.length} мод(ов) из конфигурации`);
                updateModsList();
                updateModsCount();
            })
            .catch(error => {
                logSystem(`Ошибка загрузки конфигурации: ${error.message}`, 'error');
                modsListElement.innerHTML = `
                    <div class="error">
                        Ошибка загрузки mods.json
                        <button class="btn-small" onclick="ModManager.loadModsConfig()">Повторить</button>
                    </div>`;
            });
    };
    
    const loadMod = function(modId) {
        const modConfig = modsConfig.find(m => m.id === modId);
        if (!modConfig) {
            logSystem(`Мод с ID "${modId}" не найден в конфигурации`, 'error');
            return;
        }
        
        // Проверяем, не загружен ли уже мод
        if (loadedMods.has(modId)) {
            logSystem(`Мод "${modConfig.name}" уже загружен`, 'warning');
            updateModButtonState(modId, true);
            return;
        }
        
        logSystem(`Загрузка мода: ${modConfig.name}...`);
        
        // Создаем элемент скрипта
        const script = document.createElement('script');
        script.src = Config.modsPath + modConfig.script;
        script.id = `mod-script-${modId}`;
        
        // Обработчики загрузки скрипта
        script.onload = function() {
            logSystem(`Скрипт мода "${modConfig.name}" загружен`);
            
            // Проверяем, зарегистрировался ли мод
            if (window.modsRegistry && window.modsRegistry[modId]) {
                const modInstance = window.modsRegistry[modId];
                
                // Сохраняем информацию о моде
                loadedMods.set(modId, {
                    config: modConfig,
                    scriptElement: script,
                    instance: modInstance,
                    state: 'loaded'
                });
                
                // Инициализируем мод
                initMod(modId);
                
                logSystem(`Мод "${modConfig.name}" успешно зарегистрирован и инициализирован`, 'success');
            } else {
                logSystem(`Мод "${modConfig.name}" не зарегистрировался после загрузки`, 'error');
            }
        };
        
        script.onerror = function() {
            logSystem(`Ошибка загрузки скрипта мода: ${modConfig.name}`, 'error');
            document.head.removeChild(script);
        };
        
        // Добавляем скрипт в DOM
        document.head.appendChild(script);
        
        // Обновляем состояние кнопки
        updateModButtonState(modId, 'loading');
    };
    
    const unloadMod = function(modId) {
        const modData = loadedMods.get(modId);
        if (!modData) {
            logSystem(`Мод с ID "${modId}" не загружен`, 'warning');
            return;
        }
        
        logSystem(`Выгрузка мода: ${modData.config.name}...`);
        
        // Вызываем деструктор мода, если он есть
        if (modData.instance && typeof modData.instance.destroy === 'function') {
            modData.instance.destroy(pixiApp);
        }
        
        // Удаляем скрипт из DOM
        const script = document.getElementById(`mod-script-${modId}`);
        if (script) {
            document.head.removeChild(script);
        }
        
        // Удаляем из реестра
        if (window.modsRegistry && window.modsRegistry[modId]) {
            delete window.modsRegistry[modId];
        }
        
        // Удаляем из loadedMods
        loadedMods.delete(modId);
        
        // Обновляем UI
        updateModButtonState(modId, false);
        
        logSystem(`Мод "${modData.config.name}" выгружен`, 'success');
        
        // Проверяем, есть ли еще загруженные моды
        checkCanvasVisibility();
    };
    
    const unloadAllMods = function() {
        logSystem("Выгрузка всех модов...");
        
        // Создаем копию ключей, так как мы будем удалять из Map
        const modIds = Array.from(loadedMods.keys());
        
        modIds.forEach(modId => {
            unloadMod(modId);
        });
        
        logSystem("Все моды выгружены", 'success');
    };
    
    // ==================== ПРИВАТНЫЕ МЕТОДЫ ====================
    
    const createPixiApp = function() {
        if (pixiApp) return;
        
        try {
            pixiApp = new PIXI.Application({
                width: 600,
                height: 400,
                backgroundColor: 0x1a1a2e,
                antialias: true,
                resolution: window.devicePixelRatio || 1
            });
            
            // Скрываем канвас пока не загружен ни один мод
            pixiApp.view.style.display = 'none';
            pixiApp.view.classList.add('pixi-canvas');
            
            canvasContainer.appendChild(pixiApp.view);
            logSystem("Pixi.js приложение создано", 'success');
        } catch (error) {
            logSystem(`Ошибка создания Pixi приложения: ${error.message}`, 'error');
        }
    };
    
    const initMod = function(modId) {
        const modData = loadedMods.get(modId);
        if (!modData || !modData.instance) return;
        
        try {
            // Вызываем инициализацию мода
            if (typeof modData.instance.init === 'function') {
                modData.instance.init(pixiApp);
                modData.state = 'initialized';
                
                // Показываем канвас Pixi
                if (pixiApp) {
                    pixiApp.view.style.display = 'block';
                    canvasPlaceholder.style.display = 'none';
                }
                
                // Обновляем UI
                updateModButtonState(modId, true);
            }
        } catch (error) {
            logSystem(`Ошибка инициализации мода "${modData.config.name}": ${error.message}`, 'error');
        }
    };
    
    const updateModsList = function() {
        if (!modsListElement) return;
        
        if (modsConfig.length === 0) {
            modsListElement.innerHTML = '<div class="empty">Нет доступных модов</div>';
            return;
        }
        
        let html = '';
        
        modsConfig.forEach(mod => {
            const isLoaded = loadedMods.has(mod.id);
            const isInitialized = isLoaded && loadedMods.get(mod.id).state === 'initialized';
            
            html += `
                <div class="mod-card ${isInitialized ? 'active' : ''}" id="mod-card-${mod.id}">
                    <div class="mod-header">
                        <div class="mod-icon">${mod.icon || '📦'}</div>
                        <div class="mod-info">
                            <h4>${mod.name}</h4>
                            <p class="mod-description">${mod.description || 'Без описания'}</p>
                            <div class="mod-meta">
                                <span class="mod-author">👤 ${mod.author || 'Неизвестно'}</span>
                                <span class="mod-version">v${mod.version || '1.0'}</span>
                            </div>
                        </div>
                    </div>
                    <div class="mod-controls">
                        <button class="btn-mod ${isInitialized ? 'btn-unload' : 'btn-load'}" 
                                onclick="ModManager.${isInitialized ? 'unloadMod' : 'loadMod'}('${mod.id}')"
                                id="mod-btn-${mod.id}"
                                ${isLoaded && !isInitialized ? 'disabled' : ''}>
                            ${isInitialized ? '🗑️ Выгрузить' : '📥 Загрузить'}
                            ${isLoaded && !isInitialized ? ' (загрузка...)' : ''}
                        </button>
                        <div class="mod-status">
                            <span class="status-indicator ${isInitialized ? 'active' : 'inactive'}"></span>
                            ${isInitialized ? 'Активен' : 'Неактивен'}
                        </div>
                    </div>
                </div>
            `;
        });
        
        modsListElement.innerHTML = html;
    };
    
    const updateModButtonState = function(modId, state) {
        const button = document.getElementById(`mod-btn-${modId}`);
        const card = document.getElementById(`mod-card-${modId}`);
        
        if (!button || !card) return;
        
        if (state === true || state === 'initialized') {
            // Мод загружен и инициализирован
            button.textContent = '🗑️ Выгрузить';
            button.className = 'btn-mod btn-unload';
            button.onclick = () => unloadMod(modId);
            card.classList.add('active');
            
            // Обновляем статус
            const statusElement = card.querySelector('.mod-status');
            if (statusElement) {
                statusElement.innerHTML = '<span class="status-indicator active"></span> Активен';
            }
        } else if (state === 'loading') {
            // Мод в процессе загрузки
            button.textContent = 'Загрузка...';
            button.disabled = true;
            button.className = 'btn-mod btn-load';
            card.classList.remove('active');
        } else {
            // Мод не загружен
            button.textContent = '📥 Загрузить';
            button.disabled = false;
            button.className = 'btn-mod btn-load';
            button.onclick = () => loadMod(modId);
            card.classList.remove('active');
            
            // Обновляем статус
            const statusElement = card.querySelector('.mod-status');
            if (statusElement) {
                statusElement.innerHTML = '<span class="status-indicator inactive"></span> Неактивен';
            }
        }
    };
    
    const updateModsCount = function() {
        const countElement = document.getElementById('mods-count');
        if (countElement) {
            countElement.textContent = `Модов: ${modsConfig.length} (загружено: ${loadedMods.size})`;
        }
    };
    
    const checkCanvasVisibility = function() {
        if (!pixiApp) return;
        
        // Проверяем, есть ли инициализированные моды
        let hasInitializedMods = false;
        for (const modData of loadedMods.values()) {
            if (modData.state === 'initialized') {
                hasInitializedMods = true;
                break;
            }
        }
        
        if (hasInitializedMods) {
            pixiApp.view.style.display = 'block';
            canvasPlaceholder.style.display = 'none';
        } else {
            pixiApp.view.style.display = 'none';
            canvasPlaceholder.style.display = 'flex';
        }
    };
    
    const logSystem = function(message, type = 'info') {
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = {
            time: timestamp,
            message: message,
            type: type
        };
        
        systemLog.push(logEntry);
        
        // Ограничиваем лог 50 записями
        if (systemLog.length > 50) {
            systemLog.shift();
        }
        
        // Обновляем отображение лога
        updateSystemLog();
        
        // Выводим в консоль
        const consoleMethod = type === 'error' ? 'error' : type === 'warning' ? 'warn' : 'log';
        console[consoleMethod](`[ModManager ${timestamp}] ${message}`);
    };
    
    const updateSystemLog = function() {
        if (!systemLogElement) return;
        
        let html = '';
        for (let i = systemLog.length - 1; i >= 0; i--) {
            const entry = systemLog[i];
            html += `<div class="log-entry log-${entry.type}">
                        <span class="log-time">[${entry.time}]</span>
                        <span class="log-message">${entry.message}</span>
                     </div>`;
        }
        
        systemLogElement.innerHTML = html;
    };
    
    const startStatsUpdater = function() {
        if (statsInterval) clearInterval(statsInterval);
        
        statsInterval = setInterval(() => {
            updateStats();
        }, 1000);
    };
    
    const updateStats = function() {
        // Обновляем счетчик загруженных модов
        const loadedCountElement = document.getElementById('loaded-mods-count');
        if (loadedCountElement) {
            let initializedCount = 0;
            for (const modData of loadedMods.values()) {
                if (modData.state === 'initialized') initializedCount++;
            }
            loadedCountElement.textContent = initializedCount;
        }
        
        // Обновляем счетчик активных объектов
        const objectsCountElement = document.getElementById('active-objects-count');
        if (objectsCountElement && pixiApp && pixiApp.stage) {
            // Приблизительный подсчет дочерних элементов
            const count = pixiApp.stage.children.length;
            objectsCountElement.textContent = count;
        }
        
        // Обновляем использование памяти
        const memoryElement = document.getElementById('memory-usage');
        if (memoryElement && performance.memory) {
            const usedMB = Math.round(performance.memory.usedJSHeapSize / (1024 * 1024));
            memoryElement.textContent = `${usedMB} MB`;
        }
        
        // Обновляем счетчик модов
        updateModsCount();
    };
    
    // ==================== ГЛОБАЛЬНЫЙ РЕЕСТР МОДОВ ====================
    // Создаем глобальный объект для регистрации модов
    window.modsRegistry = window.modsRegistry || {};
    
    // ==================== ЭКСПОРТ ПУБЛИЧНЫХ МЕТОДОВ ====================
    return {
        init,
        loadModsConfig,
        loadMod,
        unloadMod,
        unloadAllMods,
        
        // Для отладки
        _getLoadedMods: () => loadedMods,
        _getPixiApp: () => pixiApp
    };
})();

// Экспортируем глобально
window.ModManager = ModManager;