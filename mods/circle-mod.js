// circle-mod.js - Мод с анимированным кругом

(function(modRegistry) {
    const MOD_ID = 'circle';
    
    // Создаем объект мода
    const circleMod = {
        init: function(app) {
            console.log(`Инициализация мода ${MOD_ID}`);
            
            this.app = app;
            this.circles = [];
            
            // Создаем главный круг
            const mainCircle = new PIXI.Graphics();
            mainCircle.beginFill(0xFF3300);
            mainCircle.drawCircle(300, 200, 80);
            mainCircle.endFill();
            mainCircle.interactive = true;
            mainCircle.buttonMode = true;
            
            // Добавляем эффект свечения
            const glow = new PIXI.Graphics();
            glow.beginFill(0xFFAA00, 0.5);
            glow.drawCircle(300, 200, 90);
            glow.endFill();
            
            this.mainCircle = mainCircle;
            this.glow = glow;
            
            app.stage.addChild(glow);
            app.stage.addChild(mainCircle);
            
            // Создаем маленькие круги
            for (let i = 0; i < 5; i++) {
                const smallCircle = new PIXI.Graphics();
                const color = Math.random() * 0xFFFFFF;
                smallCircle.beginFill(color);
                smallCircle.drawCircle(0, 0, 15 + Math.random() * 10);
                smallCircle.endFill();
                
                smallCircle.x = 300;
                smallCircle.y = 200;
                
                this.circles.push({
                    graphics: smallCircle,
                    angle: (i / 5) * Math.PI * 2,
                    speed: 0.02 + Math.random() * 0.02,
                    radius: 100 + Math.random() * 50
                });
                
                app.stage.addChild(smallCircle);
            }
            
            // Анимация
            this.animationFrame = 0;
            app.ticker.add(this.animate, this);
            
            // Обработчик клика
            mainCircle.on('pointerdown', () => {
                this.changeColor();
            });
            
            console.log(`Мод ${MOD_ID} успешно инициализирован`);
        },
        
        animate: function(delta) {
            this.animationFrame += 0.05;
            
            // Пульсация главного круга
            const scale = 0.9 + Math.sin(this.animationFrame) * 0.1;
            this.mainCircle.scale.set(scale);
            this.glow.scale.set(scale * 1.1);
            
            // Вращение маленьких кругов
            this.circles.forEach(circle => {
                circle.angle += circle.speed;
                circle.graphics.x = 300 + Math.cos(circle.angle) * circle.radius;
                circle.graphics.y = 200 + Math.sin(circle.angle) * circle.radius;
                
                // Легкое изменение размера
                const circleScale = 0.8 + Math.sin(this.animationFrame * 2 + circle.angle) * 0.2;
                circle.graphics.scale.set(circleScale);
            });
            
            // Вращение свечения
            this.glow.rotation += 0.005;
        },
        
        changeColor: function() {
            const newColor = Math.random() * 0xFFFFFF;
            this.mainCircle.clear();
            this.mainCircle.beginFill(newColor);
            this.mainCircle.drawCircle(300, 200, 80);
            this.mainCircle.endFill();
            
            // Меняем цвет маленьких кругов
            this.circles.forEach(circle => {
                const smallColor = Math.random() * 0xFFFFFF;
                circle.graphics.clear();
                circle.graphics.beginFill(smallColor);
                circle.graphics.drawCircle(0, 0, 15 + Math.random() * 10);
                circle.graphics.endFill();
            });
        },
        
        destroy: function(app) {
            console.log(`Уничтожение мода ${MOD_ID}`);
            
            // Удаляем тикер анимации
            if (this.app && this.app.ticker) {
                this.app.ticker.remove(this.animate, this);
            }
            
            // Удаляем графику
            if (this.mainCircle && app.stage) {
                app.stage.removeChild(this.mainCircle);
                this.mainCircle.destroy();
            }
            
            if (this.glow && app.stage) {
                app.stage.removeChild(this.glow);
                this.glow.destroy();
            }
            
            // Удаляем маленькие круги
            this.circles.forEach(circle => {
                if (circle.graphics && app.stage) {
                    app.stage.removeChild(circle.graphics);
                    circle.graphics.destroy();
                }
            });
            
            this.circles = [];
            this.mainCircle = null;
            this.glow = null;
            this.app = null;
            
            console.log(`Мод ${MOD_ID} уничтожен`);
        }
    };
    
    // Регистрируем мод в глобальном реестре
    modRegistry[MOD_ID] = circleMod;
    console.log(`Мод ${MOD_ID} зарегистрирован в системе`);
    
})(window.modsRegistry || (window.modsRegistry = {}));