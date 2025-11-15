// Configuración global del chatbot
const CHATBOT_CONFIG = {
    API_URL: 'http://localhost:5005/webhooks/rest/webhook',
    MAX_MESSAGE_LENGTH: 500,
    TYPING_DELAY: 1500,
    AUTO_SCROLL_DELAY: 100,
    SESSION_STORAGE_KEY: 'sumabot_session',
    MAX_RETRY_ATTEMPTS: 3
};

// Clase principal del chatbot
class SumabotChat {
    constructor() {
        this.isTyping = false;
        this.messageCount = 0;
        this.sessionId = this.generateSessionId();
        this.retryCount = 0;
        
        // Elementos del DOM
        this.elements = {
            chatMessages: document.getElementById('chatMessages'),
            userInput: document.getElementById('userInput'),
            sendButton: document.getElementById('sendButton'),
            typingIndicator: document.getElementById('typingIndicator'),
            charCount: document.getElementById('charCount'),
            quickReplies: document.getElementById('quickReplies'),
            helpModal: document.getElementById('helpModal'),
            modalOverlay: document.getElementById('modalOverlay'),
            infoPanel: document.getElementById('infoPanel'),
            welcomeTime: document.getElementById('welcome-time')
        };
        
        this.initializeChat();
        this.bindEvents();
        this.loadChatHistory();
        this.setWelcomeTime();
    }
    
    // Inicializar el chat
    initializeChat() {
        console.log('🤖 Sumabot inicializado');
        this.adjustInputHeight();
        this.updateCharacterCount();
        
        // Configurar auto-resize del textarea
        this.elements.userInput.addEventListener('input', () => {
            this.adjustInputHeight();
            this.updateCharacterCount();
        });
    }
    
    // Generar ID único de sesión
    generateSessionId() {
        return 'sumabot_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    // Establecer hora de bienvenida
    setWelcomeTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('es-PE', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        if (this.elements.welcomeTime) {
            this.elements.welcomeTime.textContent = timeString;
        }
    }
    
    // Vincular eventos del DOM
    bindEvents() {
        // Enviar mensaje
        this.elements.sendButton.addEventListener('click', () => this.handleSendMessage());
        
        // Enviar con Enter (pero Shift+Enter para nueva línea)
        this.elements.userInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleSendMessage();
            }
        });
        
        // Respuestas rápidas
        this.elements.quickReplies.addEventListener('click', (e) => {
            if (e.target.classList.contains('quick-reply-btn')) {
                const message = e.target.getAttribute('data-message');
                this.sendMessage(message);
            }
        });
        
        // Botón de ayuda
        const helpBtn = document.getElementById('help-btn');
        if (helpBtn) {
            helpBtn.addEventListener('click', () => this.openHelpModal());
        }
        
        // Cerrar modal de ayuda
        const closeHelpBtn = document.getElementById('closeHelpModal');
        if (closeHelpBtn) {
            closeHelpBtn.addEventListener('click', () => this.closeHelpModal());
        }
        
        // Cerrar modal al hacer click en overlay
        this.elements.modalOverlay.addEventListener('click', () => this.closeHelpModal());
        
        // Botón minimizar
        const minimizeBtn = document.getElementById('minimize-btn');
        if (minimizeBtn) {
            minimizeBtn.addEventListener('click', () => this.toggleMinimize());
        }
        
        // Panel de información
        const closePanel = document.getElementById('closePanel');
        if (closePanel) {
            closePanel.addEventListener('click', () => this.toggleInfoPanel());
        }
        
        // Botón adjuntar (placeholder)
        const attachBtn = document.getElementById('attach-btn');
        if (attachBtn) {
            attachBtn.addEventListener('click', () => this.handleAttachment());
        }
        
        // Escape para cerrar modales
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeHelpModal();
            }
        });
        
        // Prevenir envío si está vacío
        this.elements.userInput.addEventListener('input', () => {
            this.toggleSendButton();
        });
    }
    
    // Manejar envío de mensaje
    async handleSendMessage() {
        const message = this.elements.userInput.value.trim();
        
        if (!message || this.isTyping) {
            return;
        }
        
        if (message.length > CHATBOT_CONFIG.MAX_MESSAGE_LENGTH) {
            this.showError('El mensaje es demasiado largo. Máximo 500 caracteres.');
            return;
        }
        
        await this.sendMessage(message);
    }
    
    // Enviar mensaje al chatbot
    async sendMessage(message) {
        if (this.isTyping) return;
        
        try {
            // Limpiar input y mostrar mensaje del usuario
            this.elements.userInput.value = '';
            this.adjustInputHeight();
            this.updateCharacterCount();
            this.toggleSendButton();
            
            // Mostrar mensaje del usuario
            this.addMessage(message, 'user');
            
            // Mostrar indicador de escritura
            this.showTypingIndicator();
            
            // Simular delay de procesamiento
            await this.delay(CHATBOT_CONFIG.TYPING_DELAY);
            
            // Enviar a la API (o simular respuesta)
            const response = await this.callChatbotAPI(message);
            
            // Ocultar indicador de escritura
            this.hideTypingIndicator();
            
            // Mostrar respuesta del bot
            if (response && response.length > 0) {
                for (const botMessage of response) {
                    await this.delay(300); // Delay entre mensajes múltiples
                    this.addMessage(botMessage.text || botMessage.message, 'bot');
                }
            } else {
                this.addMessage(this.getFallbackMessage(), 'bot');
            }
            
            // Actualizar respuestas rápidas
            this.updateQuickReplies(message);
            
            // Guardar en historial
            this.saveChatHistory();
            
            this.retryCount = 0; // Reset retry count on success
            
        } catch (error) {
            console.error('Error limpiando localStorage:', error);
        }
    }
};

// Inicialización cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    // Limpiar storage viejo
    SumabotUtils.cleanOldStorage();
    
    // Inicializar chatbot
    window.sumabotChat = new SumabotChat();
    
    // Agregar estilos adicionales dinámicamente
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                opacity: 0;
                transform: translateX(100%);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }
        
        @keyframes slideOut {
            from {
                opacity: 1;
                transform: translateX(0);
            }
            to {
                opacity: 0;
                transform: translateX(100%);
            }
        }
        
        .chat-container.minimized {
            height: 60px;
            overflow: hidden;
        }
        
        .chat-container.minimized .chat-messages,
        .chat-container.minimized .quick-replies,
        .chat-container.minimized .chat-input-container {
            display: none;
        }
        
        .info-panel.hidden {
            display: none;
        }
        
        .send-btn.active {
            background: linear-gradient(135deg, var(--success-color), #20c997);
            transform: scale(1.05);
        }
        
        .error-message {
            font-family: inherit;
            font-size: 14px;
            font-weight: 500;
            box-shadow: 0 4px 12px rgba(220, 53, 69, 0.3);
        }
        
        @media (max-width: 768px) {
            .error-message {
                top: 10px;
                right: 10px;
                left: 10px;
                text-align: center;
            }
        }
    `;
    document.head.appendChild(style);
    
    // Configurar service worker para PWA (opcional)
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registrado:', registration);
            })
            .catch(error => {
                console.log('SW falló:', error);
            });
    }
    
    // Event listeners adicionales
    
    // Detectar pérdida de conectividad
    window.addEventListener('online', () => {
        window.sumabotChat.addMessage('✅ Conexión restaurada. Ya puedes enviar mensajes normalmente.', 'bot');
    });
    
    window.addEventListener('offline', () => {
        window.sumabotChat.addMessage('⚠️ Sin conexión a internet. Las respuestas pueden estar limitadas.', 'bot');
    });
    
    // Manejar cambios de tamaño de ventana
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            // Reajustar elementos si es necesario
            window.sumabotChat.scrollToBottom();
        }, 250);
    });
    
    // Manejar visibilidad de la página (para pausar/reanudar funciones)
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            // Página oculta - pausar animaciones si es necesario
            console.log('Página oculta');
        } else {
            // Página visible - reanudar
            console.log('Página visible');
            window.sumabotChat.scrollToBottom();
        }
    });
    
    // Prevenir zoom en iOS en inputs
    if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
        const userInput = document.getElementById('userInput');
        if (userInput) {
            userInput.addEventListener('focus', () => {
                document.querySelector('meta[name=viewport]').setAttribute(
                    'content', 
                    'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no'
                );
            });
            
            userInput.addEventListener('blur', () => {
                document.querySelector('meta[name=viewport]').setAttribute(
                    'content', 
                    'width=device-width, initial-scale=1'
                );
            });
        }
    }
    
    console.log('🚀 Sumabot cargado exitosamente!');
    console.log('💡 Usa window.sumabotChat para acceder a la instancia del chatbot');
    console.log('📊 Usa window.sumabotChat.getSessionStats() para ver estadísticas');
});

// Funciones globales de desarrollo/debug
window.sumabotDebug = {
    // Simular mensaje del servidor
    simulateServerMessage(message) {
        if (window.sumabotChat) {
            window.sumabotChat.addMessage(message, 'bot');
        }
    },
    
    // Limpiar chat
    clearChat() {
        if (window.sumabotChat) {
            window.sumabotChat.clearChat();
        }
    },
    
    // Mostrar estadísticas
    showStats() {
        if (window.sumabotChat) {
            console.table(window.sumabotChat.getSessionStats());
        }
    },
    
    // Simular pérdida de conexión
    simulateOffline() {
        window.dispatchEvent(new Event('offline'));
    },
    
    // Simular restauración de conexión
    simulateOnline() {
        window.dispatchEvent(new Event('online'));
    },
    
    // Probar todas las respuestas predefinidas
    testAllResponses() {
        const testMessages = [
            'Hola',
            '¿Cómo me matriculo?',
            '¿Cuáles son los horarios?',
            'Necesito un certificado',
            '¿Cómo me titulo?',
            'Gracias',
            'Adiós',
            'pregunta sin respuesta conocida'
        ];
        
        let delay = 0;
        testMessages.forEach((msg, index) => {
            setTimeout(() => {
                window.sumabotChat.sendMessage(msg);
            }, delay);
            delay += 3000; // 3 segundos entre mensajes
        });
    }
};

// Configuración de errores globales
window.addEventListener('error', (event) => {
    console.error('Error global capturado:', event.error);
    
    // Mostrar error amigable al usuario solo si es crítico
    if (event.error && event.error.message && !event.error.message.includes('Script error')) {
        if (window.sumabotChat) {
            window.sumabotChat.showError('Se produjo un error inesperado. Recarga la página si persiste.');
        }
    }
});

// Configuración para promesas rechazadas
window.addEventListener('unhandledrejection', (event) => {
    console.error('Promise rechazada:', event.reason);
    
    // Prevenir que aparezca en consola del navegador
    event.preventDefault();
    
    // Solo mostrar error al usuario si es un error de red crítico
    if (event.reason && event.reason.toString().includes('fetch')) {
        if (window.sumabotChat) {
            window.sumabotChat.showError('Error de conexión. Verifica tu internet.');
        }
    }
});

// Exportar para uso en módulos (si se usa)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SumabotChat, SumabotUtils };
}

// AMD support
if (typeof define === 'function' && define.amd) {
    define([], function() {
        return { SumabotChat, SumabotUtils };
    });
}

/*
 * NOTAS PARA EL DESARROLLADOR:
 * 
 * 1. CONFIGURACIÓN DE RASA:
 *    - Cambia CHATBOT_CONFIG.API_URL a tu servidor Rasa
 *    - El servidor debe estar corriendo en: rasa run --enable-api --cors "*"
 * 
 * 2. RESPUESTAS SIMULADAS:
 *    - Las respuestas en getSimulatedResponse() son para desarrollo
 *    - En producción, el chatbot usará las respuestas de Rasa
 * 
 * 3. PERSONALIZACIÓN:
 *    - Modifica las variables CSS en :root para cambiar colores
 *    - Ajusta CHATBOT_CONFIG para cambiar comportamientos
 * 
 * 4. TESTING:
 *    - Usa window.sumabotDebug.testAllResponses() para probar
 *    - Revisa console.log para debugging
 * 
 * 5. PRODUCCIÓN:
 *    - Minifica este archivo
 *    - Configura Service Worker para modo offline
 *    - Agrega analytics si es necesario
 * 
 * 6. ACCESIBILIDAD:
 *    - El chat incluye ARIA labels y manejo de focus
 *    - Compatible con lectores de pantalla
 *    - Navegación por teclado disponible
 * 
 * 7. RESPONSIVE:
 *    - Optimizado para móviles y tablets
 *    - Funciones touch-friendly
 *    - Previene zoom en iOS
 * 
 * 8. ALMACENAMIENTO:
 *    - Chat history se guarda en localStorage
 *    - Se limpia automáticamente después de 7 días
 *    - Configuración de usuario persiste entre sesiones
 */
            console.error('Error enviando mensaje:', error);
            this.hideTypingIndicator();
            
            if (this.retryCount < CHATBOT_CONFIG.MAX_RETRY_ATTEMPTS) {
                this.retryCount++;
                this.addMessage(
                    `Lo siento, hubo un problema de conexión. Reintentando... (${this.retryCount}/${CHATBOT_CONFIG.MAX_RETRY_ATTEMPTS})`,
                    'bot'
                );
                setTimeout(() => this.sendMessage(message), 2000);
            } else {
                this.addMessage(this.getErrorMessage(), 'bot');
                this.retryCount = 0;
            }
        }
    }
    
    // Llamar API del chatbot
    async callChatbotAPI(message) {
        // Si hay un servidor Rasa corriendo, usar la API real
        try {
            const response = await fetch(CHATBOT_CONFIG.API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    sender: this.sessionId,
                    message: message
                })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
            
        } catch (error) {
            console.log('API no disponible, usando respuestas simuladas');
            return this.getSimulatedResponse(message);
        }
    }
    
    // Obtener respuesta simulada (para desarrollo sin servidor Rasa)
    getSimulatedResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        // Respuestas simuladas basadas en palabras clave
        if (lowerMessage.includes('hola') || lowerMessage.includes('saludo')) {
            return [{
                text: "¡Hola! 👋 Soy Sumabot, tu asistente virtual de EPIS-UNAJMA. Estoy aquí para ayudarte con consultas sobre matrícula, horarios, trámites y titulación. ¿En qué puedo asistirte?"
            }];
        }
        
        if (lowerMessage.includes('matrícula') || lowerMessage.includes('matricul')) {
            return [{
                text: `📚 **INFORMACIÓN DE MATRÍCULA - EPIS UNAJMA**

🗓️ **Fechas importantes:**
• Matrícula regular: Del 15 al 25 de marzo 2025
• Matrícula extemporánea: Del 26 de marzo al 2 de abril 2025

📋 **Requisitos:**
• Record académico actualizado
• Solvencia económica
• Ficha de matrícula firmada por el tutor

🔗 **Sistema:** academia.unajma.edu.pe
📞 **Consultas:** Coordinación EPIS - coord.epis@unajma.edu.pe

¿Necesitas información más específica sobre algún aspecto de la matrícula?`
            }];
        }
        
        if (lowerMessage.includes('horario')) {
            return [{
                text: `🕐 **HORARIOS DE CLASES - EPIS**

⏰ **Horarios disponibles:**
• **Mañana:** 8:00 AM - 12:00 PM
• **Tarde:** 2:00 PM - 6:00 PM  
• **Noche:** 6:00 PM - 10:00 PM

📅 **Para horarios específicos por curso:**
• Ingresa al sistema académico: academia.unajma.edu.pe
• Consulta con tu coordinador de semestre
• Contacta secretaría académica: secretaria.epis@unajma.edu.pe

¿Necesitas ayuda con algún curso específico?`
            }];
        }
        
        if (lowerMessage.includes('trámite') || lowerMessage.includes('certificado') || lowerMessage.includes('constancia')) {
            return [{
                text: `📄 **TRÁMITES ADMINISTRATIVOS - EPIS**

📋 **Trámites más solicitados:**

**🎓 Certificado de estudios:**
• Solicitud dirigida al director
• Voucher de pago (S/. 15.00)
• Copia de DNI
• Tiempo: 3-5 días hábiles

**📝 Constancia de estudios:**
• Solicitud simple
• Voucher de pago (S/. 10.00)
• Tiempo: 2-3 días hábiles

**📊 Record académico:**
• Solicitud al área académica
• Voucher de pago (S/. 20.00)
• Tiempo: 3-5 días hábiles

📍 **Lugar:** Mesa de partes EPIS
⏰ **Horario:** Lunes a Viernes 8:00 AM - 4:00 PM

¿Qué trámite específico necesitas realizar?`
            }];
        }
        
        if (lowerMessage.includes('titulación') || lowerMessage.includes('título') || lowerMessage.includes('graduación')) {
            return [{
                text: `🎓 **PROCESO DE TITULACIÓN - EPIS**

📋 **Modalidades disponibles:**

**1. 📖 Tesis:**
• Investigación original + sustentación
• Duración: 8-12 meses
• Asesor académico requerido

**2. 💼 Trabajo de suficiencia profesional:**
• Experiencia laboral mínima 3 años
• Informe técnico profesional
• Duración: 4-6 meses

**3. 📝 Examen de suficiencia:**
• Evaluación integral de conocimientos
• Preparación: 2-3 meses
• Examen oral y escrito

**📄 Requisitos generales:**
• 100% de créditos aprobados
• Constancia de no adeudo
• Bachiller en Ingeniería de Sistemas
• Certificado de idioma extranjero

¿Te interesa información específica sobre alguna modalidad?`
            }];
        }
        
        if (lowerMessage.includes('gracias') || lowerMessage.includes('thank')) {
            return [{
                text: "¡De nada! 😊 Me alegra haber podido ayudarte. Si tienes más consultas sobre EPIS-UNAJMA, no dudes en preguntarme. ¡Que tengas un excelente día! 🎓"
            }];
        }
        
        if (lowerMessage.includes('adiós') || lowerMessage.includes('chau') || lowerMessage.includes('bye')) {
            return [{
                text: "¡Hasta luego! 👋 Recuerda que estoy aquí 24/7 para ayudarte con tus consultas académicas. ¡Que tengas éxito en tus estudios! 🎓✨"
            }];
        }
        
        // Respuesta por defecto
        return [{
            text: `🤔 No estoy seguro de cómo responder a eso específicamente. 

🔍 **Puedo ayudarte con:**
• 📚 Información sobre matrícula
• 🕐 Consultas de horarios
• 📄 Trámites administrativos
• 🎓 Proceso de titulación

💡 **Intenta preguntar:**
• "¿Cómo me matriculo?"
• "¿Cuáles son los horarios?"
• "Necesito un certificado"
• "¿Cómo me titulo?"

O si necesitas ayuda específica, contacta directamente:
📧 coord.epis@unajma.edu.pe
📞 (083) 321-245`
        }];
    }
    
    // Agregar mensaje al chat
    addMessage(text, sender, timestamp = null) {
        this.messageCount++;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        messageDiv.setAttribute('data-message-id', this.messageCount);
        
        const avatarDiv = document.createElement('div');
        avatarDiv.className = 'message-avatar';
        
        if (sender === 'bot') {
            avatarDiv.innerHTML = '<span class="bot-icon">🤖</span>';
        } else {
            avatarDiv.innerHTML = '<span class="user-icon">👤</span>';
        }
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        const textDiv = document.createElement('div');
        textDiv.className = 'message-text';
        textDiv.innerHTML = this.formatMessage(text);
        
        const timeDiv = document.createElement('div');
        timeDiv.className = 'message-time';
        const time = timestamp || new Date();
        timeDiv.innerHTML = `<span>${time.toLocaleTimeString('es-PE', { 
            hour: '2-digit', 
            minute: '2-digit' 
        })}</span>`;
        
        contentDiv.appendChild(textDiv);
        contentDiv.appendChild(timeDiv);
        
        messageDiv.appendChild(avatarDiv);
        messageDiv.appendChild(contentDiv);
        
        // Insertar antes del typing indicator
        const typingIndicator = this.elements.typingIndicator;
        this.elements.chatMessages.insertBefore(messageDiv, typingIndicator);
        
        // Scroll automático
        setTimeout(() => {
            this.scrollToBottom();
        }, CHATBOT_CONFIG.AUTO_SCROLL_DELAY);
        
        // Animar entrada
        messageDiv.classList.add('slide-up');
    }
    
    // Formatear mensaje (convertir markdown básico)
    formatMessage(text) {
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
            .replace(/\*(.*?)\*/g, '<em>$1</em>') // Italic
            .replace(/```(.*?)```/gs, '<code>$1</code>') // Code blocks
            .replace(/`(.*?)`/g, '<code>$1</code>') // Inline code
            .replace(/\n/g, '<br>') // Line breaks
            .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>'); // Links
    }
    
    // Mostrar indicador de escritura
    showTypingIndicator() {
        this.isTyping = true;
        this.elements.typingIndicator.style.display = 'block';
        this.elements.typingIndicator.classList.add('show');
        this.elements.sendButton.disabled = true;
        this.scrollToBottom();
    }
    
    // Ocultar indicador de escritura
    hideTypingIndicator() {
        this.isTyping = false;
        this.elements.typingIndicator.classList.remove('show');
        setTimeout(() => {
            this.elements.typingIndicator.style.display = 'none';
        }, 300);
        this.elements.sendButton.disabled = false;
    }
    
    // Scroll al final del chat
    scrollToBottom() {
        this.elements.chatMessages.scrollTop = this.elements.chatMessages.scrollHeight;
    }
    
    // Ajustar altura del textarea
    adjustInputHeight() {
        const input = this.elements.userInput;
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    }
    
    // Actualizar contador de caracteres
    updateCharacterCount() {
        const length = this.elements.userInput.value.length;
        this.elements.charCount.textContent = length;
        
        // Cambiar color según proximidad al límite
        if (length > CHATBOT_CONFIG.MAX_MESSAGE_LENGTH * 0.9) {
            this.elements.charCount.style.color = '#dc3545'; // Rojo
        } else if (length > CHATBOT_CONFIG.MAX_MESSAGE_LENGTH * 0.7) {
            this.elements.charCount.style.color = '#ffc107'; // Amarillo
        } else {
            this.elements.charCount.style.color = '#6c757d'; // Gris normal
        }
    }
    
    // Alternar botón de envío
    toggleSendButton() {
        const hasText = this.elements.userInput.value.trim().length > 0;
        this.elements.sendButton.disabled = !hasText || this.isTyping;
        
        if (hasText && !this.isTyping) {
            this.elements.sendButton.classList.add('active');
        } else {
            this.elements.sendButton.classList.remove('active');
        }
    }
    
    // Actualizar respuestas rápidas
    updateQuickReplies(lastMessage) {
        const lowerMessage = lastMessage.toLowerCase();
        let newReplies = [];
        
        if (lowerMessage.includes('matrícula')) {
            newReplies = [
                { text: "📅 Fechas específicas", message: "¿Cuáles son las fechas exactas de matrícula?" },
                { text: "📋 Requisitos completos", message: "¿Qué documentos necesito para matricularme?" },
                { text: "💰 Costos", message: "¿Cuánto cuesta la matrícula?" },
                { text: "🔗 Sistema online", message: "¿Cómo accedo al sistema de matrícula?" }
            ];
        } else if (lowerMessage.includes('trámite')) {
            newReplies = [
                { text: "📜 Certificado", message: "¿Cómo tramito un certificado de estudios?" },
                { text: "📝 Constancia", message: "Necesito una constancia de estudios" },
                { text: "📊 Record académico", message: "¿Cómo obtengo mi record académico?" },
                { text: "⏱️ Tiempos", message: "¿Cuánto demoran los trámites?" }
            ];
        } else {
            // Respuestas por defecto
            newReplies = [
                { text: "👋 Saludar", message: "Hola" },
                { text: "📚 Matrícula", message: "¿Cómo me matriculo?" },
                { text: "🕐 Horarios", message: "¿Cuáles son los horarios?" },
                { text: "📄 Trámites", message: "¿Qué trámites puedo hacer?" }
            ];
        }
        
        // Actualizar botones
        this.elements.quickReplies.innerHTML = '';
        newReplies.forEach(reply => {
            const button = document.createElement('button');
            button.className = 'quick-reply-btn';
            button.setAttribute('data-message', reply.message);
            button.textContent = reply.text;
            this.elements.quickReplies.appendChild(button);
        });
    }
    
    // Abrir modal de ayuda
    openHelpModal() {
        this.elements.helpModal.style.display = 'block';
        this.elements.modalOverlay.style.display = 'block';
        document.body.style.overflow = 'hidden';
        
        // Focus management
        setTimeout(() => {
            const closeBtn = document.getElementById('closeHelpModal');
            if (closeBtn) closeBtn.focus();
        }, 100);
    }
    
    // Cerrar modal de ayuda
    closeHelpModal() {
        this.elements.helpModal.style.display = 'none';
        this.elements.modalOverlay.style.display = 'none';
        document.body.style.overflow = 'auto';
        
        // Return focus to help button
        const helpBtn = document.getElementById('help-btn');
        if (helpBtn) helpBtn.focus();
    }
    
    // Alternar minimización del chat
    toggleMinimize() {
        const chatContainer = document.querySelector('.chat-container');
        chatContainer.classList.toggle('minimized');
        
        // Guardar estado
        const isMinimized = chatContainer.classList.contains('minimized');
        localStorage.setItem('sumabot_minimized', isMinimized);
    }
    
    // Alternar panel de información
    toggleInfoPanel() {
        this.elements.infoPanel.classList.toggle('hidden');
        
        // Guardar estado
        const isHidden = this.elements.infoPanel.classList.contains('hidden');
        localStorage.setItem('sumabot_info_panel_hidden', isHidden);
    }
    
    // Manejar adjuntos (placeholder)
    handleAttachment() {
        this.addMessage('📎 La función de adjuntos estará disponible próximamente. Por ahora, describe tu consulta por texto.', 'bot');
    }
    
    // Guardar historial del chat
    saveChatHistory() {
        try {
            const messages = Array.from(this.elements.chatMessages.querySelectorAll('.message:not(.welcome-message)'))
                .map(msg => ({
                    text: msg.querySelector('.message-text').textContent,
                    sender: msg.classList.contains('user-message') ? 'user' : 'bot',
                    timestamp: msg.querySelector('.message-time span').textContent
                }));
            
            const chatData = {
                sessionId: this.sessionId,
                messages: messages.slice(-20), // Guardar solo últimos 20 mensajes
                timestamp: new Date().toISOString()
            };
            
            localStorage.setItem(CHATBOT_CONFIG.SESSION_STORAGE_KEY, JSON.stringify(chatData));
        } catch (error) {
            console.error('Error guardando historial:', error);
        }
    }
    
    // Cargar historial del chat
    loadChatHistory() {
        try {
            const savedData = localStorage.getItem(CHATBOT_CONFIG.SESSION_STORAGE_KEY);
            if (savedData) {
                const chatData = JSON.parse(savedData);
                
                // Cargar solo si la sesión es reciente (últimas 24 horas)
                const sessionTime = new Date(chatData.timestamp);
                const now = new Date();
                const hoursDiff = (now - sessionTime) / (1000 * 60 * 60);
                
                if (hoursDiff < 24 && chatData.messages) {
                    // Restaurar mensajes
                    chatData.messages.forEach(msg => {
                        this.addMessage(msg.text, msg.sender, new Date(msg.timestamp));
                    });
                }
            }
            
            // Cargar estado de minimización
            const isMinimized = localStorage.getItem('sumabot_minimized') === 'true';
            if (isMinimized) {
                document.querySelector('.chat-container').classList.add('minimized');
            }
            
            // Cargar estado del panel de información
            const isPanelHidden = localStorage.getItem('sumabot_info_panel_hidden') === 'true';
            if (isPanelHidden) {
                this.elements.infoPanel.classList.add('hidden');
            }
            
        } catch (error) {
            console.error('Error cargando historial:', error);
        }
    }
    
    // Obtener mensaje de error
    getErrorMessage() {
        const errorMessages = [
            "😔 Lo siento, no puedo conectarme al servidor en este momento. Por favor, intenta más tarde o contacta directamente a coord.epis@unajma.edu.pe",
            "🔧 Parece que hay un problema técnico. Mientras tanto, puedes llamar al (083) 321-245 para consultas urgentes.",
            "⚠️ No puedo procesar tu consulta ahora. Para ayuda inmediata, visita la coordinación EPIS en horario de atención."
        ];
        return errorMessages[Math.floor(Math.random() * errorMessages.length)];
    }
    
    // Obtener mensaje de respaldo
    getFallbackMessage() {
        return `🤔 No tengo una respuesta específica para eso, pero puedo ayudarte con:

📚 **Información sobre matrícula**
🕐 **Consultas de horarios** 
📄 **Trámites administrativos**
🎓 **Proceso de titulación**

💡 Intenta reformular tu pregunta o contacta directamente:
📧 coord.epis@unajma.edu.pe
📞 (083) 321-245`;
    }
    
    // Mostrar mensaje de error
    showError(message) {
        // Crear elemento de error temporal
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #dc3545;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 1000;
            animation: slideIn 0.3s ease-out;
        `;
        
        document.body.appendChild(errorDiv);
        
        // Remover después de 3 segundos
        setTimeout(() => {
            errorDiv.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                if (document.body.contains(errorDiv)) {
                    document.body.removeChild(errorDiv);
                }
            }, 300);
        }, 3000);
    }
    
    // Función de delay
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    // Limpiar chat (método público para testing)
    clearChat() {
        const messages = this.elements.chatMessages.querySelectorAll('.message:not(.welcome-message)');
        messages.forEach(msg => msg.remove());
        this.messageCount = 0;
        localStorage.removeItem(CHATBOT_CONFIG.SESSION_STORAGE_KEY);
    }
    
    // Obtener estadísticas de la sesión
    getSessionStats() {
        return {
            sessionId: this.sessionId,
            messageCount: this.messageCount,
            isTyping: this.isTyping,
            sessionDuration: Date.now() - parseInt(this.sessionId.split('_')[1])
        };
    }
}

// Funciones de utilidad globales
const SumabotUtils = {
    // Detectar dispositivo móvil
    isMobile() {
        return window.innerWidth <= 768;
    },
    
    // Formatear tiempo relativo
    timeAgo(timestamp) {
        const now = new Date();
        const time = new Date(timestamp);
        const diffInSeconds = Math.floor((now - time) / 1000);
        
        if (diffInSeconds < 60) return 'Ahora';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
        return `${Math.floor(diffInSeconds / 86400)}d`;
    },
    
    // Limpiar localStorage viejo
    cleanOldStorage() {
        try {
            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.startsWith('sumabot_') && key !== CHATBOT_CONFIG.SESSION_STORAGE_KEY) {
                    const data = localStorage.getItem(key);
                    if (data) {
                        const parsed = JSON.parse(data);
                        if (parsed.timestamp) {
                            const age = Date.now() - new Date(parsed.timestamp).getTime();
                            if (age > 7 * 24 * 60 * 60 * 1000) { // 7 días
                                localStorage.removeItem(key);
                            }
                        }
                    }
                }
            });
        } catch (error) {