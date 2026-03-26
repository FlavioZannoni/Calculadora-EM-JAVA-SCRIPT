 class Calculator {
    constructor() {
        this.currentInput = '0';
        this.previousInput = '';
        this.operation = null;
        this.waitingForNewInput = false;
        this.history = JSON.parse(localStorage.getItem('calcHistory')) || [];
        this.init();
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.bindKeyboard();
        this.updateDisplay();
    }

    cacheElements() {
        this.display = document.getElementById('display');
        this.historyDisplay = document.getElementById('history');
        this.historyList = document.getElementById('historyList');
        this.historyPanel = document.getElementById('historyPanel');
        this.themeBtn = document.getElementById('themeBtn');
        this.historyToggle = document.getElementById('historyToggle');
        this.clearHistoryBtn = document.getElementById('clearHistory');
        this.closeHistoryBtn = document.getElementById('closeHistory');
        this.notification = document.getElementById('notification');
    }

    bindEvents() {
        // Botões numéricos
        document.querySelectorAll('[data-number]').forEach(button => {
            button.addEventListener('click', () => this.inputNumber(button.dataset.number));
        });

        // Operadores
        document.querySelectorAll('[data-operator]').forEach(button => {
            button.addEventListener('click', () => this.inputOperator(button.dataset.operator));
        });

        // Ações
        document.querySelectorAll('[data-action]').forEach(button => {
            button.addEventListener('click', () => {
                const action = button.dataset.action;
                if (action === 'clear') this.clear();
                if (action === 'delete') this.delete();
                if (action === 'decimal') this.inputDecimal();
                if (action === 'equals') this.calculate();
            });
        });

        // Funções extras
        document.querySelectorAll('[data-function]').forEach(button => {
            button.addEventListener('click', () => {
                const func = button.dataset.function;
                this.applyFunction(func);
            });
        });

        // Tema
        this.themeBtn.addEventListener('click', () => this.toggleTheme());

        // Histórico
        this.historyToggle.addEventListener('click', () => this.toggleHistory());
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        this.closeHistoryBtn.addEventListener('click', () => this.closeHistory());
    }

    bindKeyboard() {
        document.addEventListener('keydown', (e) => {
            e.preventDefault();
            
            if (e.key >= '0' && e.key <= '9') {
                this.inputNumber(e.key);
            } else if (e.key === '.') {
                this.inputDecimal();
            } else if (['+', '-', '*', '/', '%'].includes(e.key)) {
                this.inputOperator(e.key);
            } else if (e.key === 'Enter' || e.key === '=') {
                this.calculate();
            } else if (e.key === 'Escape' || e.key === 'Delete') {
                this.clear();
            } else if (e.key === 'Backspace') {
                this.delete();
            } else if (e.key === '(' || e.key === ')') {
                // Suporte para parênteses pode ser adicionado futuramente
            }
        });
    }

    inputNumber(number) {
        if (this.waitingForNewInput) {
            this.currentInput = number;
            this.waitingForNewInput = false;
        } else {
            this.currentInput = this.currentInput === '0' ? number : this.currentInput + number;
        }
        this.updateDisplay();
    }

    inputOperator(nextOperator) {
        const inputValue = parseFloat(this.currentInput);

        if (this.operation && !this.waitingForNewInput) {
            this.calculate();
        }

        this.previousInput = this.currentInput;
        this.operation = nextOperator;
        this.waitingForNewInput = true;
        
        this.updateDisplay();
    }

    inputDecimal() {
        if (this.waitingForNewInput) {
            this.currentInput = '0.';
            this.waitingForNewInput = false;
        } else if (!this.currentInput.includes('.')) {
            this.currentInput += '.';
        }
        this.updateDisplay();
    }

    clear() {
        this.currentInput = '0';
        this.previousInput = '';
        this.operation = null;
        this.waitingForNewInput = false;
        this.updateDisplay();
    }

    delete() {
        if (this.currentInput.length > 1) {
            this.currentInput = this.currentInput.slice(0, -1);
        } else {
            this.currentInput = '0';
        }
        this.updateDisplay();
    }

    calculate() {
        if (!this.operation || this.waitingForNewInput) {
            return;
        }

        const prev = parseFloat(this.previousInput);
        const current = parseFloat(this.currentInput);
        let result;

        switch (this.operation) {
            case '+':
                result = prev + current;
                break;
            case '-':
                result = prev - current;
                break;
            case '*':
                result = prev * current;
                break;
            case '/':
                if (current === 0) {
                    this.showNotification('Erro: Divisão por zero!', 'error');
                    return;
                }
                result = prev / current;
                break;
            case '%':
                result = prev % current;
                break;
            default:
                return;
        }

        // Formatar resultado para evitar números como 0.30000000000000004
        result = Math.round(result * 100000000) / 100000000;

        // Adicionar ao histórico
        const historyEntry = `${this.previousInput} ${this.operation} ${this.currentInput} = ${result}`;
        this.addToHistory(historyEntry);

        this.currentInput = result.toString();
        this.operation = null;
        this.previousInput = '';
        this.waitingForNewInput = true;
        
        this.updateDisplay();
    }

    applyFunction(func) {
        const value = parseFloat(this.currentInput);
        let result;

        switch (func) {
            case 'square':
                result = value * value;
                break;
            case 'sqrt':
                if (value < 0) {
                    this.showNotification('Erro: Raiz de número negativo!', 'error');
                    return;
                }
                result = Math.sqrt(value);
                break;
            case 'inverse':
                if (value === 0) {
                    this.showNotification('Erro: Divisão por zero!', 'error');
                    return;
                }
                result = 1 / value;
                break;
            case 'negate':
                result = -value;
                break;
        }

        result = Math.round(result * 100000000) / 100000000;
        const historyEntry = `${func}(${value}) = ${result}`;
        this.addToHistory(historyEntry);

        this.currentInput = result.toString();
        this.updateDisplay();
    }

    updateDisplay() {
        this.display.textContent = this.formatNumber(this.currentInput);
        
        if (this.operation) {
            this.historyDisplay.textContent = `${this.formatNumber(this.previousInput)} ${this.operation}`;
        } else {
            this.historyDisplay.textContent = '';
        }
    }

    formatNumber(number) {
        const num = parseFloat(number);
        if (isNaN(num)) return '0';
        
        // Formatar números grandes
        if (num.toString().length > 12) {
            return num.toExponential(6);
        }
        
        // Adicionar separadores de milhar
        const parts = num.toString().split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        
        return parts.join('.');
    }

    addToHistory(entry) {
        this.history.unshift({
            id: Date.now(),
            entry: entry,
            timestamp: new Date().toLocaleTimeString()
        });

        if (this.history.length > 20) {
            this.history.pop();
        }

        this.saveHistory();
        this.updateHistoryList();
    }

    updateHistoryList() {
        this.historyList.innerHTML = '';
        
        this.history.forEach(item => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="history-entry">${item.entry}</div>
                <div class="history-time">${item.timestamp}</div>
            `;
            
            // Permitir clicar em um item do histórico para usar o resultado
            li.addEventListener('click', () => {
                const result = item.entry.split('=')[1]?.trim();
                if (result) {
                    this.currentInput = result;
                    this.updateDisplay();
                    this.showNotification('Resultado copiado para o display!', 'success');
                }
            });
            
            this.historyList.appendChild(li);
        });
    }

    toggleHistory() {
        this.historyPanel.style.display = 
            this.historyPanel.style.display === 'block' ? 'none' : 'block';
    }

    closeHistory() {
        this.historyPanel.style.display = 'none';
    }

    clearHistory() {
        if (confirm('Tem certeza que deseja limpar todo o histórico?')) {
            this.history = [];
            this.saveHistory();
            this.updateHistoryList();
            this.showNotification('Histórico limpo!', 'success');
        }
    }

    saveHistory() {
        localStorage.setItem('calcHistory', JSON.stringify(this.history));
    }

    toggleTheme() {
        const body = document.body;
        const moonIcon = document.querySelector('.fa-moon');
        const sunIcon = document.querySelector('.fa-sun');
        
        if (body.classList.contains('dark-theme')) {
            body.classList.remove('dark-theme');
            moonIcon.style.display = 'block';
            sunIcon.style.display = 'none';
            localStorage.setItem('calculatorTheme', 'light');
        } else {
            body.classList.add('dark-theme');
            moonIcon.style.display = 'none';
            sunIcon.style.display = 'block';
            localStorage.setItem('calculatorTheme', 'dark');
        }
    }

    showNotification(message, type = 'info') {
        this.notification.textContent = message;
        this.notification.style.background = 
            type === 'error' ? 'var(--clear-bg)' : 
            type === 'success' ? 'var(--equals-bg)' : 'var(--operator-bg)';
        
        this.notification.style.display = 'block';
        
        setTimeout(() => {
            this.notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                this.notification.style.display = 'none';
                this.notification.style.animation = '';
            }, 300);
        }, 3000);
    }
}

// Inicializar calculadora quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    const calculator = new Calculator();
    
    // Aplicar tema salvo
    const savedTheme = localStorage.getItem('calculatorTheme') || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        document.querySelector('.fa-moon').style.display = 'none';
        document.querySelector('.fa-sun').style.display = 'block';
    }
    
    // Adicionar animação de entrada para os botões
    document.querySelectorAll('.btn').forEach((btn, index) => {
        btn.style.animationDelay = `${index * 0.05}s`;
        btn.style.animation = 'btnPopIn 0.3s ease forwards';
        btn.style.opacity = '0';
    });
    
    // Adicionar a animação CSS
    const style = document.createElement('style');
    style.textContent = `
        @keyframes btnPopIn {
            from {
                opacity: 0;
                transform: scale(0.8);
            }
            to {
                opacity: 1;
                transform: scale(1);
            }
        }
        @keyframes slideOutRight {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
});