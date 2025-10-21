class ChatBot {
  constructor() {
    this.chatMessages = document.getElementById("chatMessages");
    this.messageInput = document.getElementById("messageInput");
    this.sendButton = document.getElementById("sendButton");
    this.isProcessing = false;
    this.expectingEmail = false;
    this.expectingSchedule = false;

    this.initializeEventListeners();
    this.enableInput();
  }

  initializeEventListeners() {
    this.sendButton.addEventListener("click", () => this.sendMessage());
    this.messageInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter" && !this.isProcessing) {
        this.sendMessage();
      }
    });

    // Delegate event listeners for option buttons
    this.chatMessages.addEventListener("click", (e) => {
      if (e.target.classList.contains("option-btn")) {
        const value = e.target.getAttribute("data-value");
        
        if (value === "pay") {
          this.initializePayment();
        } else if (value === "schedule") {
          this.addMessage(e.target.textContent, "user");
          this.sendToBot(value);
        } else {
          this.addMessage(e.target.textContent, "user");
          this.sendToBot(value);
        }
        
        // Disable clicked button
        e.target.disabled = true;
      }
    });

    // Check for payment status in URL
    this.checkPaymentStatus();
  }

  checkPaymentStatus() {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get("payment");

    if (paymentStatus === "success") {
      this.addBotMessage({
        text: "✅ Payment successful! Thank you for your order. 🎉",
        options: [
          { value: "1", text: "Place New Order" },
          { value: "98", text: "See Order History" },
        ]
      });

      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (paymentStatus === "failed") {
      this.addBotMessage({
        text: "❌ Payment failed. Please try again.",
        options: [
          { value: "1", text: "Place New Order" },
          { value: "97", text: "View Current Order" },
        ]
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (paymentStatus === "error") {
      this.addBotMessage({
        text: "⚠️ An error occurred during payment. Please try again.",
        options: [{ value: "1", text: "Restart" }]
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  enableInput() {
    this.messageInput.disabled = false;
    this.sendButton.disabled = false;
    this.messageInput.focus();
    this.isProcessing = false;
  }

  disableInput() {
    this.messageInput.disabled = true;
    this.sendButton.disabled = true;
    this.isProcessing = true;
  }

  addMessage(text, type) {
    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${type}-message`;

    const contentDiv = document.createElement("div");
    contentDiv.className = "message-content";

    if (typeof text === "string") {
      contentDiv.innerHTML = this.sanitizeHTML(text);
    } else {
      contentDiv.appendChild(text);
    }

    messageDiv.appendChild(contentDiv);
    this.chatMessages.appendChild(messageDiv);
    this.scrollToBottom();
  }

  addBotMessage(response) {
   
    if (typeof response === 'string') {
      this.addMessage(response, "bot");
      return;
    }

    let messageHtml = `<p>${this.escapeHtml(response.text)}</p>`;

    // Check for special input expectations
    this.expectingEmail = response.expectingEmail || false;
    this.expectingSchedule = response.expectingSchedule || false;

    // Update placeholder based on expected input
    if (this.expectingEmail) {
      this.messageInput.placeholder = "Enter your email address...";
    } else if (this.expectingSchedule) {
      this.messageInput.placeholder = "Enter date and time (YYYY-MM-DD HH:MM)...";
    } else {
      this.messageInput.placeholder = "Type your selection...";
    }

    if (response.options && response.options.length > 0) {
      messageHtml += '<div class="options">';
      response.options.forEach((option) => {
        const buttonClass = option.value === "pay" 
          ? "option-btn payment-btn" 
          : "option-btn";
        messageHtml += `<button class="${buttonClass}" data-value="${this.escapeHtml(option.value)}">${this.escapeHtml(option.text)}</button>`;
      });
      messageHtml += "</div>";
    }

    if (response.order) {
      messageHtml += this.formatOrder(response.order);
    }

    if (response.orders) {
      messageHtml += this.formatOrderHistory(response.orders);
    }

    if (response.menuItems) {
      this.currentMenuItems = response.menuItems;
    }

    this.addMessage(messageHtml, "bot");
  }

  formatOrder(order) {
    let html = '<div class="order-details">';
    html += "<h4>📋 Order Details:</h4>";
    
    if (order.items && order.items.length > 0) {
      order.items.forEach((item) => {
        const itemName = item.menuItem?.name || 'Unknown Item';
        const itemPrice = item.price || 0;
        const quantity = item.quantity || 1;
        html += `<div class="order-item">
                  <span>${this.escapeHtml(itemName)} x ${quantity}</span>
                  <span>₦${(itemPrice * quantity).toLocaleString()}</span>
              </div>`;
      });
    }
    
    html += `<div class="order-total">💰 Total: ₦${(order.totalAmount || 0).toLocaleString()}</div>`;
    
    if (order.scheduledFor) {
      const scheduledDate = new Date(order.scheduledFor);
      html += `<div class="order-scheduled">📅 Scheduled for: ${scheduledDate.toLocaleString()}</div>`;
    }
    
    html += "</div>";
    return html;
  }

  formatOrderHistory(orders) {
    let html = "";
    orders.forEach((order) => {
      const orderId = order._id ? order._id.toString().slice(-6) : 'N/A';
      const orderDate = order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A';
      const status = order.status || 'unknown';
      const paymentStatus = order.paymentStatus || 'pending';
      
      html += '<div class="order-details order-history-item">';
      html += `<h4>📦 Order #${this.escapeHtml(orderId)} (${this.escapeHtml(orderDate)})</h4>`;
      html += `<p><strong>Status:</strong> <span class="status-badge status-${this.escapeHtml(status)}">${this.escapeHtml(status)}</span> | `;
      html += `<strong>Payment:</strong> <span class="status-badge status-${this.escapeHtml(paymentStatus)}">${this.escapeHtml(paymentStatus)}</span></p>`;
      
      if (order.items && order.items.length > 0) {
        order.items.forEach((item) => {
          const itemName = item.menuItem?.name || 'Unknown Item';
          const itemPrice = item.price || 0;
          const quantity = item.quantity || 1;
          html += `<div class="order-item">
                      <span>${this.escapeHtml(itemName)} x ${quantity}</span>
                      <span>₦${(itemPrice * quantity).toLocaleString()}</span>
                  </div>`;
        });
      }
      
      html += `<div class="order-total">Total: ₦${(order.totalAmount || 0).toLocaleString()}</div>`;
      
      if (order.scheduledFor) {
        const scheduledDate = new Date(order.scheduledFor);
        html += `<div class="order-scheduled">Scheduled for: ${scheduledDate.toLocaleString()}</div>`;
      }
      
      html += "</div>";
    });
    return html;
  }

  async sendToBot(message) {
    this.disableInput();

    try {
      const response = await fetch("/message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const botResponse = await response.json();
      this.addBotMessage(botResponse);
    } catch (error) {
      console.error("Error sending message:", error);
      this.addBotMessage({
        text: "⚠️ Sorry, something went wrong. Please try again.",
        options: [{ value: "1", text: "Restart" }],
      });
    } finally {
      this.enableInput();
      this.messageInput.value = "";
    }
  }

  sendMessage() {
    const message = this.messageInput.value.trim();
    
    if (!message || this.isProcessing) {
      return;
    }

    // Basic validation
    if (message.length > 200) {
      this.addBotMessage({
        text: "Message too long. Please keep it under 200 characters.",
        options: []
      });
      return;
    }

    this.addMessage(this.escapeHtml(message), "user");
    this.sendToBot(message);
    this.messageInput.value = "";
  }

  async initializePayment() {
    try {
      this.addBotMessage({ text: "🔄 Initializing payment, please wait..." });
      this.disableInput();

      const response = await fetch("/payment/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Payment initialization failed");
      }

      const paymentData = await response.json();

      if (paymentData.authorization_url) {
        this.addBotMessage({ text: "✅ Redirecting to payment page..." });
        // Redirect to Paystack
        setTimeout(() => {
          window.location.href = paymentData.authorization_url;
        }, 1000);
      } else {
        throw new Error("Payment initialization failed");
      }
    } catch (error) {
      console.error("Payment error:", error);
      this.addBotMessage({
        text: `❌ ${error.message || 'Payment initialization failed. Please try again.'}`,
        options: [
          { value: "99", text: "Try Again" },
          { value: "1", text: "Place New Order" }
        ],
      });
      this.enableInput();
    }
  }

  scrollToBottom() {
    this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
  }

  escapeHtml(unsafe = "") {
    if (typeof unsafe !== 'string') {
      unsafe = String(unsafe);
    }
    return unsafe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  sanitizeHTML(html) {
    // Allow only safe HTML tags
    const allowedTags = ['p', 'div', 'span', 'strong', 'em', 'br', 'h4'];
    const temp = document.createElement('div');
    temp.innerHTML = html;
    
    // Remove scripts and dangerous elements
    const scripts = temp.querySelectorAll('script, iframe, object, embed');
    scripts.forEach(script => script.remove());
    
    return temp.innerHTML;
  }
}

// Initialize chat bot when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new ChatBot();
});