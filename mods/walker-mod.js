// walker-mod.js - Мод с простой ходилкой-бродилкой

(function(modRegistry) {
    const MOD_ID = 'walker';
    
    // Создаем объект мода
    const walkerMod = {
        init: function(app) {
            console.log(`Инициализация мода ${MOD_ID}`);
            
            this.app = app;
            this.player = null;
            this.collectibles = [];
            this.obstacles = [];
            this.keys = {};
            this.score = 0;
            this.level = 1;
            this.isGameOver = false;
            
            // Размеры сцены
            this.worldWidth = 800;
            this.worldHeight = 600;
            
            // Создаем контейнер для мира
            this.worldContainer = new PIXI.Container();
            app.stage.addChild(this.worldContainer);
            
            // Создаем фон
            this.createBackground();
            
            // Создаем игрока
            this.createPlayer();
            
            // Создаем препятствия
            this.createObstacles();
            
            // Создаем предметы для сбора
            this.createCollectibles();
            
            // Создаем UI
            this.createUI();
            
            // Устанавливаем обработчики клавиатуры
            this.setupControls();
            
            // Запускаем игровой цикл
            app.ticker.add(this.gameLoop, this);
            
            console.log(`Мод ${MOD_ID} успешно инициализирован`);
        },
        
        createBackground: function() {
            // Градиентный фон
            const background = new PIXI.Graphics();
            
            // Рисуем градиент вручную (Pixi не поддерживает градиенты в Graphics)
            for (let i = 0; i < this.worldHeight; i += 5) {
                const color = new PIXI.Color([
                    0.1 + (i / this.worldHeight) * 0.3,
                    0.2 + (i / this.worldHeight) * 0.4,
                    0.3 + (i / this.worldHeight) * 0.3,
                    1
                ]);
                
                background.beginFill(color);
                background.drawRect(0, i, this.worldWidth, 5);
                background.endFill();
            }
            
            // Рисуем сетку
            background.lineStyle(1, 0x2D3748, 0.3);
            for (let x = 0; x < this.worldWidth; x += 50) {
                background.moveTo(x, 0);
                background.lineTo(x, this.worldHeight);
            }
            for (let y = 0; y < this.worldHeight; y += 50) {
                background.moveTo(0, y);
                background.lineTo(this.worldWidth, y);
            }
            
            this.worldContainer.addChild(background);
        },
        
        createPlayer: function() {
            // Создаем спрайт игрока (можно использовать текстуру, но для простоты используем Graphics)
            const player = new PIXI.Graphics();
            
            // Тело (голова и туловище)
            player.beginFill(0x4F46E5);
            player.drawCircle(0, -10, 15); // Голова
            player.drawRect(-10, 0, 20, 30); // Туловище
            player.endFill();
            
            // Глаза
            player.beginFill(0xFFFFFF);
            player.drawCircle(-5, -12, 3);
            player.drawCircle(5, -12, 3);
            player.endFill();
            
            player.beginFill(0x000000);
            player.drawCircle(-5, -12, 1.5);
            player.drawCircle(5, -12, 1.5);
            player.endFill();
            
            // Ноги
            player.beginFill(0x1E40AF);
            player.drawRect(-8, 28, 6, 12);
            player.drawRect(2, 28, 6, 12);
            player.endFill();
            
            // Руки
            player.beginFill(0x3730A3);
            player.drawRect(-15, 5, 5, 20);
            player.drawRect(10, 5, 5, 20);
            player.endFill();
            
            player.x = this.worldWidth / 2;
            player.y = this.worldHeight / 2;
            player.vx = 0;
            player.vy = 0;
            player.speed = 4;
            
            this.player = player;
            this.worldContainer.addChild(player);
        },
        
        createObstacles: function() {
            this.obstacles = [];
            
            // Создаем несколько препятствий разных форм
            const obstacleData = [
                { x: 100, y: 100, width: 80, height: 20, color: 0xDC2626 },
                { x: 300, y: 200, width: 40, height: 100, color: 0xDC2626 },
                { x: 500, y: 300, width: 100, height: 40, color: 0xDC2626 },
                { x: 200, y: 400, width: 150, height: 30, color: 0xDC2626 },
                { x: 600, y: 100, width: 30, height: 80, color: 0xDC2626 },
                { x: 50, y: 500, width: 120, height: 25, color: 0xDC2626 }
            ];
            
            obstacleData.forEach(data => {
                const obstacle = new PIXI.Graphics();
                obstacle.beginFill(data.color);
                obstacle.drawRect(-data.width/2, -data.height/2, data.width, data.height);
                obstacle.endFill();
                
                obstacle.x = data.x;
                obstacle.y = data.y;
                
                this.obstacles.push(obstacle);
                this.worldContainer.addChild(obstacle);
            });
        },
        
        createCollectibles: function() {
            this.collectibles = [];
            
            // Создаем предметы для сбора
            for (let i = 0; i < 10; i++) {
                const collectible = new PIXI.Graphics();
                const type = Math.floor(Math.random() * 3);
                let color, size;
                
                switch(type) {
                    case 0: // Монетка
                        color = 0xFBBF24;
                        size = 10;
                        collectible.points = 10;
                        collectible.type = 'coin';
                        break;
                    case 1: // Кристалл
                        color = 0x60A5FA;
                        size = 15;
                        collectible.points = 20;
                        collectible.type = 'crystal';
                        break;
                    case 2: // Сердце
                        color = 0xF87171;
                        size = 12;
                        collectible.points = 15;
                        collectible.type = 'heart';
                        break;
                }
                
                // Рисуем предмет
                collectible.beginFill(color);
                
                if (collectible.type === 'coin') {
                    collectible.drawCircle(0, 0, size);
                    collectible.beginFill(0xFFD700);
                    collectible.drawCircle(0, 0, size * 0.6);
                    collectible.endFill();
                } else if (collectible.type === 'crystal') {
                    // Простой ромб
                    collectible.drawPolygon([
                        -size, 0,
                        0, -size,
                        size, 0,
                        0, size
                    ]);
                } else if (collectible.type === 'heart') {
                    // Упрощенное сердце
                    collectible.drawEllipse(-size/2, 0, size/2, size);
                    collectible.drawEllipse(size/2, 0, size/2, size);
                    collectible.drawRect(-size/2, -size/2, size, size/2);
                }
                
                collectible.endFill();
                
                // Размещаем в случайном месте, не пересекаясь с препятствиями
                let validPosition = false;
                let x, y;
                
                while (!validPosition) {
                    x = 50 + Math.random() * (this.worldWidth - 100);
                    y = 50 + Math.random() * (this.worldHeight - 100);
                    
                    validPosition = true;
                    
                    // Проверяем пересечение с препятствиями
                    for (const obstacle of this.obstacles) {
                        const dx = Math.abs(x - obstacle.x);
                        const dy = Math.abs(y - obstacle.y);
                        
                        if (dx < 50 && dy < 50) {
                            validPosition = false;
                            break;
                        }
                    }
                    
                    // Проверяем пересечение с другими предметами
                    for (const other of this.collectibles) {
                        const dx = Math.abs(x - other.x);
                        const dy = Math.abs(y - other.y);
                        
                        if (dx < 30 && dy < 30) {
                            validPosition = false;
                            break;
                        }
                    }
                    
                    // Проверяем, чтобы не был слишком близко к игроку
                    if (Math.abs(x - this.player.x) < 60 && Math.abs(y - this.player.y) < 60) {
                        validPosition = false;
                    }
                }
                
                collectible.x = x;
                collectible.y = y;
                
                // Анимация парения
                collectible.baseY = y;
                collectible.floatTime = Math.random() * Math.PI * 2;
                
                this.collectibles.push(collectible);
                this.worldContainer.addChild(collectible);
            }
        },
        
        createUI: function() {
            // Создаем контейнер для UI
            this.uiContainer = new PIXI.Container();
            this.app.stage.addChild(this.uiContainer);
            
            // Стиль текста
            const textStyle = new PIXI.TextStyle({
                fontFamily: 'Arial',
                fontSize: 20,
                fill: '#FFFFFF',
                stroke: '#000000',
                strokeThickness: 3,
                dropShadow: true,
                dropShadowColor: '#000000',
                dropShadowBlur: 4,
                dropShadowAngle: Math.PI / 6,
                dropShadowDistance: 3,
            });
            
            // Счет
            this.scoreText = new PIXI.Text('Счёт: 0', textStyle);
            this.scoreText.x = 10;
            this.scoreText.y = 10;
            this.uiContainer.addChild(this.scoreText);
            
            // Уровень
            this.levelText = new PIXI.Text('Уровень: 1', textStyle);
            this.levelText.x = 10;
            this.levelText.y = 40;
            this.uiContainer.addChild(this.levelText);
            
            // Инструкции
            const instructionStyle = new PIXI.TextStyle({
                fontFamily: 'Arial',
                fontSize: 16,
                fill: '#A0AEC0',
                align: 'right'
            });
            
            this.instructionsText = new PIXI.Text('Управление: WASD или стрелки', instructionStyle);
            this.instructionsText.x = this.app.screen.width - this.instructionsText.width - 10;
            this.instructionsText.y = 10;
            this.uiContainer.addChild(this.instructionsText);
            
            // Сообщение об окончании игры
            this.gameOverText = new PIXI.Text('', {
                fontFamily: 'Arial',
                fontSize: 36,
                fill: '#F56565',
                stroke: '#000000',
                strokeThickness: 4,
                align: 'center'
            });
            this.gameOverText.visible = false;
            this.uiContainer.addChild(this.gameOverText);
        },
        
        setupControls: function() {
            // Обработчики нажатия клавиш
            const onKeyDown = (e) => {
                this.keys[e.key.toLowerCase()] = true;
                
                // Перезапуск игры при нажатии R
                if (e.key.toLowerCase() === 'r' && this.isGameOver) {
                    this.restartGame();
                }
            };
            
            const onKeyUp = (e) => {
                this.keys[e.key.toLowerCase()] = false;
            };
            
            // Добавляем обработчики
            window.addEventListener('keydown', onKeyDown);
            window.addEventListener('keyup', onKeyUp);
            
            // Сохраняем ссылки для удаления при выгрузке
            this.keyDownHandler = onKeyDown;
            this.keyUpHandler = onKeyUp;
        },
        
        updatePlayer: function() {
            if (this.isGameOver) return;
            
            // Сбрасываем скорость
            this.player.vx = 0;
            this.player.vy = 0;
            
            // Обработка управления
            if (this.keys['w'] || this.keys['arrowup']) {
                this.player.vy = -this.player.speed;
            }
            if (this.keys['s'] || this.keys['arrowdown']) {
                this.player.vy = this.player.speed;
            }
            if (this.keys['a'] || this.keys['arrowleft']) {
                this.player.vx = -this.player.speed;
            }
            if (this.keys['d'] || this.keys['arrowright']) {
                this.player.vx = this.player.speed;
            }
            
            // Нормализация диагонального движения
            if (this.player.vx !== 0 && this.player.vy !== 0) {
                this.player.vx *= 0.7071; // 1/√2
                this.player.vy *= 0.7071;
            }
            
            // Обновляем позицию
            const newX = this.player.x + this.player.vx;
            const newY = this.player.y + this.player.vy;
            
            // Проверяем столкновения с границами
            if (newX >= 20 && newX <= this.worldWidth - 20) {
                this.player.x = newX;
            }
            if (newY >= 20 && newY <= this.worldHeight - 20) {
                this.player.y = newY;
            }
            
            // Проверяем столкновения с препятствиями
            for (const obstacle of this.obstacles) {
                if (this.checkCollision(this.player, obstacle, 20, 50)) {
                    // Отталкиваем игрока
                    const dx = this.player.x - obstacle.x;
                    const dy = this.player.y - obstacle.y;
                    const angle = Math.atan2(dy, dx);
                    
                    this.player.x += Math.cos(angle) * 3;
                    this.player.y += Math.sin(angle) * 3;
                }
            }
        },
        
        updateCollectibles: function() {
            // Анимируем предметы (парение)
            this.collectibles.forEach(collectible => {
                collectible.floatTime += 0.05;
                collectible.y = collectible.baseY + Math.sin(collectible.floatTime) * 5;
                collectible.rotation += 0.02;
            });
            
            // Проверяем сбор предметов
            for (let i = this.collectibles.length - 1; i >= 0; i--) {
                const collectible = this.collectibles[i];
                
                if (this.checkCollision(this.player, collectible, 20, 15)) {
                    // Увеличиваем счет
                    this.score += collectible.points;
                    this.scoreText.text = `Счёт: ${this.score}`;
                    
                    // Удаляем собранный предмет
                    this.worldContainer.removeChild(collectible);
                    this.collectibles.splice(i, 1);
                    
                    // Создаем эффект сбора
                    this.createCollectEffect(collectible.x, collectible.y, collectible.type);
                    
                    // Проверяем, собраны ли все предметы
                    if (this.collectibles.length === 0) {
                        this.nextLevel();
                    }
                }
            }
        },
        
        createCollectEffect: function(x, y, type) {
            const particles = [];
            const color = type === 'coin' ? 0xFBBF24 : 
                         type === 'crystal' ? 0x60A5FA : 0xF87171;
            
            for (let i = 0; i < 8; i++) {
                const particle = new PIXI.Graphics();
                particle.beginFill(color);
                particle.drawCircle(0, 0, 3);
                particle.endFill();
                
                particle.x = x;
                particle.y = y;
                
                particle.vx = (Math.random() - 0.5) * 5;
                particle.vy = (Math.random() - 0.5) * 5;
                particle.life = 30;
                
                particles.push(particle);
                this.worldContainer.addChild(particle);
            }
            
            // Анимация частиц
            const animateParticles = () => {
                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    p.vy += 0.1; // Гравитация
                    p.life--;
                    
                    if (p.life <= 0) {
                        this.worldContainer.removeChild(p);
                        particles.splice(i, 1);
                    }
                }
                
                if (particles.length > 0) {
                    requestAnimationFrame(animateParticles);
                }
            };
            
            animateParticles();
        },
        
        nextLevel: function() {
            this.level++;
            this.levelText.text = `Уровень: ${this.level}`;
            
            // Увеличиваем скорость игрока
            this.player.speed += 0.5;
            
            // Добавляем больше препятствий
            for (let i = 0; i < 2; i++) {
                const obstacle = new PIXI.Graphics();
                const width = 40 + Math.random() * 80;
                const height = 20 + Math.random() * 40;
                const x = 50 + Math.random() * (this.worldWidth - 100);
                const y = 50 + Math.random() * (this.worldHeight - 100);
                
                obstacle.beginFill(0xDC2626);
                obstacle.drawRect(-width/2, -height/2, width, height);
                obstacle.endFill();
                
                obstacle.x = x;
                obstacle.y = y;
                
                this.obstacles.push(obstacle);
                this.worldContainer.addChild(obstacle);
            }
            
            // Создаем новые предметы для сбора
            this.createCollectibles();
            
            // Показываем сообщение о новом уровне
            this.showMessage(`Уровень ${this.level}!`, 0x48BB78);
        },
        
        showMessage: function(text, color) {
            const message = new PIXI.Text(text, {
                fontFamily: 'Arial',
                fontSize: 32,
                fill: color,
                stroke: '#000000',
                strokeThickness: 4,
                align: 'center'
            });
            
            message.x = this.app.screen.width / 2 - message.width / 2;
            message.y = this.app.screen.height / 2 - 50;
            message.alpha = 0;
            
            this.uiContainer.addChild(message);
            
            // Анимация появления и исчезновения
            let alpha = 0;
            let direction = 0.05;
            
            const animate = () => {
                alpha += direction;
                message.alpha = alpha;
                
                if (alpha >= 1) {
                    direction = -0.02;
                }
                
                if (alpha <= 0) {
                    this.uiContainer.removeChild(message);
                } else {
                    requestAnimationFrame(animate);
                }
            };
            
            animate();
        },
        
        gameLoop: function() {
            if (this.isGameOver) return;
            
            this.updatePlayer();
            this.updateCollectibles();
            
            // Обновляем положение камеры (следим за игроком)
            const targetX = -this.player.x + this.app.screen.width / 2;
            const targetY = -this.player.y + this.app.screen.height / 2;
            
            // Плавное движение камеры
            this.worldContainer.x += (targetX - this.worldContainer.x) * 0.1;
            this.worldContainer.y += (targetY - this.worldContainer.y) * 0.1;
            
            // Ограничиваем движение камеры
            const maxX = 0;
            const minX = -this.worldWidth + this.app.screen.width;
            const maxY = 0;
            const minY = -this.worldHeight + this.app.screen.height;
            
            this.worldContainer.x = Math.max(minX, Math.min(maxX, this.worldContainer.x));
            this.worldContainer.y = Math.max(minY, Math.min(maxY, this.worldContainer.y));
        },
        
        checkCollision: function(obj1, obj2, radius1, radius2) {
            const dx = obj1.x - obj2.x;
            const dy = obj1.y - obj2.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            return distance < (radius1 + radius2);
        },
        
        restartGame: function() {
            // Сбрасываем состояние
            this.score = 0;
            this.level = 1;
            this.isGameOver = false;
            
            // Обновляем UI
            this.scoreText.text = 'Счёт: 0';
            this.levelText.text = 'Уровень: 1';
            this.gameOverText.visible = false;
            
            // Сбрасываем позицию игрока
            this.player.x = this.worldWidth / 2;
            this.player.y = this.worldHeight / 2;
            this.player.speed = 4;
            
            // Очищаем препятствия
            this.obstacles.forEach(obstacle => {
                this.worldContainer.removeChild(obstacle);
            });
            this.obstacles = [];
            
            // Очищаем предметы
            this.collectibles.forEach(collectible => {
                this.worldContainer.removeChild(collectible);
            });
            this.collectibles = [];
            
            // Создаем новый уровень
            this.createObstacles();
            this.createCollectibles();
        },
        
        destroy: function(app) {
            console.log(`Уничтожение мода ${MOD_ID}`);
            
            // Удаляем тикер
            if (this.app && this.app.ticker) {
                this.app.ticker.remove(this.gameLoop, this);
            }
            
            // Удаляем обработчики клавиатуры
            if (this.keyDownHandler) {
                window.removeEventListener('keydown', this.keyDownHandler);
            }
            if (this.keyUpHandler) {
                window.removeEventListener('keyup', this.keyUpHandler);
            }
            
            // Очищаем контейнеры
            if (this.worldContainer && app.stage) {
                app.stage.removeChild(this.worldContainer);
                this.worldContainer.destroy({ children: true });
            }
            
            if (this.uiContainer && app.stage) {
                app.stage.removeChild(this.uiContainer);
                this.uiContainer.destroy({ children: true });
            }
            
            // Очищаем все ссылки
            this.player = null;
            this.collectibles = null;
            this.obstacles = null;
            this.keys = null;
            this.app = null;
            
            console.log(`Мод ${MOD_ID} уничтожен`);
        }
    };
    
    // Регистрируем мод в глобальном реестре
    modRegistry[MOD_ID] = walkerMod;
    console.log(`Мод ${MOD_ID} зарегистрирован в системе`);
    
})(window.modsRegistry || (window.modsRegistry = {}));