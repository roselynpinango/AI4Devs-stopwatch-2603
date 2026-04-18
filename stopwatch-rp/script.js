/**
 * Clase Engine: Lógica de alta precisión encapsulada.
 */
class Chronometer {
    constructor(updateUI, onFinish) {
        this.updateUI = updateUI;
        this.onFinish = onFinish;
        this.timer = null;
        this.startTime = 0;
        this.accumulatedTime = 0; // Para pausar/reanudar
        this.mode = 'stopwatch';
        this.isRunning = false;
    }

    start(targetMs = 0) {
        if (this.isRunning) return;
        
        this.isRunning = true;
        const now = Date.now();

        if (this.mode === 'stopwatch') {
            this.startTime = now - this.accumulatedTime;
        } else {
            // Regla de negocio: Si es countdown, calculamos el fin basándonos en el tiempo restante
            this.startTime = now + (this.accumulatedTime || targetMs);
        }

        this.timer = setInterval(() => this.tick(), 10);
    }

    tick() {
        const now = Date.now();
        if (this.mode === 'stopwatch') {
            this.accumulatedTime = now - this.startTime;
            this.updateUI(this.format(this.accumulatedTime));
        } else {
            const remaining = this.startTime - now;
            if (remaining <= 0) {
                this.stop();
                this.accumulatedTime = 0;
                this.updateUI(this.format(0));
                this.onFinish();
            } else {
                this.accumulatedTime = remaining;
                this.updateUI(this.format(remaining));
            }
        }
    }

    stop() {
        this.isRunning = false;
        clearInterval(this.timer);
    }

    reset() {
        this.stop();
        this.accumulatedTime = 0;
        this.updateUI(this.format(0));
    }

    format(ms) {
        const h = Math.floor(ms / 3600000);
        const m = Math.floor((ms % 3600000) / 60000);
        const s = Math.floor((ms % 60000) / 1000);
        const milli = ms % 1000;
        return { 
            display: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
            ms: String(milli).padStart(3, '0')
        };
    }
}

/**
 * Controller: Maneja la interacción y reglas de validación.
 */
const AppController = (() => {
    const timeDisplay = document.getElementById('timeDisplay');
    const msDisplay = document.getElementById('msDisplay');
    const startBtn = document.getElementById('startBtn');
    const clearBtn = document.getElementById('clearBtn');
    const numpad = document.getElementById('numpad');
    
    let inputBuffer = "000000"; // HHMMSS

    const engine = new Chronometer(
        (data) => {
            timeDisplay.textContent = data.display;
            msDisplay.textContent = data.ms;
        },
        () => alert("¡Tiempo terminado!")
    );

    const updateFromBuffer = () => {
        const h = inputBuffer.slice(0, 2);
        const m = inputBuffer.slice(2, 4);
        const s = inputBuffer.slice(4, 6);
        timeDisplay.textContent = `${h}:${m}:${s}`;
        msDisplay.textContent = "000";
        
        // Calcular MS totales para validación
        const totalMs = (parseInt(h) * 3600 + parseInt(m) * 60 + parseInt(s)) * 1000;
        engine.accumulatedTime = totalMs;
        
        // Regla de Negocio: Bloquear START si el tiempo es 0
        startBtn.disabled = (totalMs === 0);
    };

    const setupListeners = () => {
        // Cambio de Modo
        document.getElementsByName('appMode').forEach(opt => {
            opt.addEventListener('change', (e) => {
                engine.mode = e.target.value;
                engine.reset();
                inputBuffer = "000000";
                if (engine.mode === 'countdown') {
                    numpad.classList.remove('hidden');
                    startBtn.disabled = true; // Inicia en 0, luego bloqueado
                } else {
                    numpad.classList.add('hidden');
                    startBtn.disabled = false;
                }
            });
        });

        // Teclado Numérico (Shift-in logic)
        document.querySelectorAll('.key').forEach(key => {
            key.addEventListener('click', () => {
                const digit = key.dataset.digit;
                inputBuffer = inputBuffer.substring(1) + digit;
                updateFromBuffer();
            });
        });

        // Botones de Acción
        startBtn.addEventListener('click', () => {
            if (!engine.isRunning) {
                engine.start();
                startBtn.textContent = "STOP";
                numpad.classList.add('hidden');
            } else {
                engine.stop();
                startBtn.textContent = "START";
                if (engine.mode === 'countdown') numpad.classList.remove('hidden');
            }
        });

        clearBtn.addEventListener('click', () => {
            engine.reset();
            inputBuffer = "000000";
            startBtn.textContent = "START";
            if (engine.mode === 'countdown') {
                startBtn.disabled = true;
                numpad.classList.remove('hidden');
            }
        });
    };

    return { init: setupListeners };
})();

document.addEventListener('DOMContentLoaded', AppController.init);