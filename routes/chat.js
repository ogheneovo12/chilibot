const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Order = require("../models/Order");
const { MenuItem } = require("../models/MenuItem");
const axios = require("axios");

const validateInput = (input) => {
  if (typeof input !== 'string') return false;
  const trimmed = input.trim();
  // Allow numbers, basic text, and email format
  return /^[a-zA-Z0-9@._\-\s]+$/.test(trimmed);
};

const getUserBySession = async (sessionId) => {
  let user = await User.findOne({ sessionId }).populate("currentOrder");
  if (!user) {
    user = new User({ sessionId });
    await user.save();
  }
  return user;
};


router.get("/", async (req, res) => {
  const user = await getUserBySession(req.sessionID);


  const welcomeMessage = {
    type: "bot",
    text: "Welcome to 🌶️ ChiliBot! Please select an option:",
    options: [
      { value: "1", text: "Place an order" },
      { value: "99", text: "Checkout order" },
      { value: "98", text: "See order history" },
      { value: "97", text: "See current order" },
      { value: "0", text: "Cancel order" },
    ],
  };

  res.render("chat", {
    welcomeMessage,
    paystackKey: process.env.PAYSTACK_PUBLIC_KEY,
  });
});


router.post("/message", async (req, res) => {
  const { message } = req.body;
  

  if (!message || !validateInput(message)) {
    return res.json({
      type: "bot",
      text: "Invalid input. Please use the provided options.",
      options: [
        { value: "1", text: "Place an order" },
        { value: "99", text: "Checkout order" },
        { value: "98", text: "See order history" },
        { value: "97", text: "See current order" },
        { value: "0", text: "Cancel order" },
      ],
    });
  }

  const user = await getUserBySession(req.sessionID);
  let response = { type: "bot", text: "" };

  try {
    const trimmedMessage = message.trim();

    switch (trimmedMessage) {
      case "1":
        // Show user menu items
        const menuItems = await MenuItem.find({ available: true });
        if (menuItems.length === 0) {
          response.text = "Sorry, no items available at the moment.";
          response.options = [{ value: "1", text: "Try Again" }];
        } else {
          response.text = "Please select an item from our menu:";
          response.options = menuItems.map((item, index) => ({
            value: `item_${index + 1}`,
            text: `${item.name} - ₦${item.price.toLocaleString()}`,
          }));
          response.menuItems = menuItems;
        }
        break;

      case "99":
        // Checkout order
        if (!user.currentOrder) {
          response.text = "No order to checkout. Please place an order first.";
          response.options = [{ value: "1", text: "Place Order" }];
          break;
        }

        const orderToCheckout = await Order.findById(user.currentOrder).populate("items.menuItem");
        
        if (!orderToCheckout || orderToCheckout.items.length === 0) {
          response.text = "No items in your order. Please add items first.";
          response.options = [{ value: "1", text: "Place Order" }];
          break;
        }

        // Ask for email if not provided
        if (!user.email) {
          response.text = "Please provide your email address for order confirmation:";
          response.expectingEmail = true;
          break;
        }

        orderToCheckout.status = "placed";
        await orderToCheckout.save();

        user.orderHistory.push(user.currentOrder);
        user.currentOrder = null;
        await user.save();

        response.text = "Order placed successfully! Choose an option:";
        response.options = [
          { value: "pay", text: "💳 Proceed to Payment" },
          { value: "schedule", text: "📅 Schedule Order" },
          { value: "1", text: "Place New Order" },
        ];
        response.order = orderToCheckout;
        break;

      case "98":
        // Order history
        const orders = await Order.find({
          user: user._id,
          status: { $in: ["placed", "paid", "scheduled"] },
        })
          .populate("items.menuItem")
          .sort({ createdAt: -1 })
          .limit(10); // Limit to last 10 orders

        if (orders.length > 0) {
          response.text = "Your Order History (Last 10 orders):";
          response.orders = orders;
          response.options = [
            { value: "1", text: "Place New Order" },
            { value: "97", text: "View Current Order" },
          ];
        } else {
          response.text = "No order history found.";
          response.options = [{ value: "1", text: "Place Order" }];
        }
        break;

      case "97":
        // Current order
        if (!user.currentOrder) {
          response.text = "No current order.";
          response.options = [{ value: "1", text: "Place Order" }];
          break;
        }

        const currentOrder = await Order.findById(user.currentOrder).populate("items.menuItem");
        
        if (!currentOrder || currentOrder.items.length === 0) {
          response.text = "Your current order is empty.";
          response.options = [{ value: "1", text: "Add Items" }];
        } else {
          response.text = "Your Current Order:";
          response.order = currentOrder;
          response.options = [
            { value: "1", text: "Add More Items" },
            { value: "99", text: "Checkout" },
            { value: "0", text: "Cancel Order" },
          ];
        }
        break;

      case "0":
        // Cancel order
        if (!user.currentOrder) {
          response.text = "No order to cancel.";
          response.options = [{ value: "1", text: "Place Order" }];
          break;
        }

        await Order.findByIdAndUpdate(user.currentOrder, {
          status: "cancelled",
        });
        user.currentOrder = null;
        await user.save();
        
        response.text = "Order cancelled successfully.";
        response.options = [
          { value: "1", text: "Place New Order" },
          { value: "98", text: "See Order History" },
        ];
        break;

      case "schedule":
        // Ask for scheduling date/time
        response.text = "Please enter your preferred date and time (format: YYYY-MM-DD HH:MM):";
        response.expectingSchedule = true;
        break;

      default:
        // Handle menu item selection
        if (trimmedMessage.startsWith("item_")) {
          const itemNumber = parseInt(trimmedMessage.replace("item_", ""));
          const menuItems = await MenuItem.find({ available: true });
          const selectedIndex = itemNumber - 1;

          if (selectedIndex >= 0 && selectedIndex < menuItems.length) {
            const selectedItem = menuItems[selectedIndex];

            // Create or update current order
            let order = user.currentOrder
              ? await Order.findById(user.currentOrder)
              : new Order({ user: user._id, items: [], totalAmount: 0 });

            // Check if item already in order, increment quantity
            const existingItemIndex = order.items.findIndex(
              item => item.menuItem.toString() === selectedItem._id.toString()
            );

            if (existingItemIndex > -1) {
              order.items[existingItemIndex].quantity += 1;
            } else {
              order.items.push({
                menuItem: selectedItem._id,
                quantity: 1,
                price: selectedItem.price,
              });
            }

            order.totalAmount += selectedItem.price;
            await order.save();

            if (!user.currentOrder) {
              user.currentOrder = order._id;
              await user.save();
            }

            response.text = `✅ ${selectedItem.name} added to your order!`;
            response.options = [
              { value: "1", text: "Add More Items" },
              { value: "97", text: "View Current Order" },
              { value: "99", text: "Checkout" },
            ];
          } else {
            response.text = "Invalid selection. Please try again.";
            response.options = [{ value: "1", text: "View Menu" }];
          }
        }
        // Handle email input
        else if (trimmedMessage.includes("@") && trimmedMessage.includes(".")) {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (emailRegex.test(trimmedMessage)) {
            user.email = trimmedMessage;
            await user.save();
            
            response.text = "Email saved! Please select option 99 again to checkout.";
            response.options = [
              { value: "99", text: "Checkout Order" },
              { value: "97", text: "View Current Order" },
            ];
          } else {
            response.text = "Invalid email format. Please try again.";
            response.expectingEmail = true;
          }
        }
        // Handle schedule date/time
        else if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}$/.test(trimmedMessage)) {
          const scheduledDate = new Date(trimmedMessage);
          const now = new Date();
          
          if (scheduledDate <= now) {
            response.text = "Please select a future date and time.";
            response.expectingSchedule = true;
          } else {
            const orders = await Order.find({
              user: user._id,
              status: "placed",
            }).sort({ createdAt: -1 }).limit(1);

            if (orders.length > 0) {
              const order = orders[0];
              order.scheduledFor = scheduledDate;
              order.status = "scheduled";
              await order.save();

              response.text = `Order scheduled for ${scheduledDate.toLocaleString()}! 🎉`;
              response.options = [
                { value: "pay", text: "Proceed to Payment" },
                { value: "1", text: "Place New Order" },
              ];
            } else {
              response.text = "No order found to schedule.";
              response.options = [{ value: "1", text: "Place Order" }];
            }
          }
        }
        else {
          response.text = "Invalid option. Please select a valid option from the menu.";
          response.options = [
            { value: "1", text: "Place an order" },
            { value: "99", text: "Checkout order" },
            { value: "98", text: "See order history" },
            { value: "97", text: "See current order" },
            { value: "0", text: "Cancel order" },
          ];
        }
    }
  } catch (error) {
    console.error("Chat error:", error);
    response.text = "An error occurred. Please try again.";
    response.options = [
      { value: "1", text: "Restart" },
      { value: "97", text: "View Current Order" },
    ];
  }

  res.json(response);
});


router.post("/payment/initialize", async (req, res) => {
  try {
    const user = await getUserBySession(req.sessionID);
    
    if (!user.email) {
      return res.status(400).json({ 
        error: "Email required",
        message: "Please provide your email before payment" 
      });
    }

    const orders = await Order.find({
      user: user._id,
      status: { $in: ["placed", "scheduled"] },
      paymentStatus: "pending",
    })
      .sort({ createdAt: -1 })
      .limit(1);

    if (orders.length === 0) {
      return res.status(400).json({ error: "No order to pay for" });
    }

    const order = orders[0];

    if (order.totalAmount <= 0) {
      return res.status(400).json({ error: "Invalid order amount" });
    }

    const paymentData = {
      email: user.email,
      amount: order.totalAmount * 100, // Paystack expects amount in kobo
      reference: `order_${order._id}_${Date.now()}`,
      callback_url: `${req.protocol}://${req.get("host")}/payment/verify`,
      metadata: {
        order_id: order._id.toString(),
        user_id: user._id.toString(),
      }
    };

    const paystackResponse = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      paymentData,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    order.paymentReference = paymentData.reference;
    await order.save();

    res.json({
      authorization_url: paystackResponse.data.data.authorization_url,
      reference: paymentData.reference,
    });
  } catch (error) {
    console.error("Payment initialization error:", error.response?.data || error.message);
    res.status(500).json({ 
      error: "Payment initialization failed",
      message: error.response?.data?.message || "Please try again"
    });
  }
});


router.get("/payment/verify", async (req, res) => {
  try {
    const { reference } = req.query;

    if (!reference) {
      return res.redirect("/?payment=error");
    }

    const verifyResponse = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    if (verifyResponse.data.data.status === "success") {
      const order = await Order.findOne({ paymentReference: reference });
      if (order) {
        order.paymentStatus = "paid";
        if (order.status !== "scheduled") {
          order.status = "paid";
        }
        await order.save();
      }

      res.redirect("/?payment=success");
    } else {
      res.redirect("/?payment=failed");
    }
  } catch (error) {
    console.error("Payment verification error:", error);
    res.redirect("/?payment=error");
  }
});

module.exports = router;