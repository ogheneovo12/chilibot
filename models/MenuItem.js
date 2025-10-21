const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: String,
  price: {
    type: Number,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  available: {
    type: Boolean,
    default: true
  }
});

const MenuItem = mongoose.model('MenuItem', menuItemSchema);

// Initialize menu items
const initializeMenu = async () => {
  try {
    const count = await MenuItem.countDocuments();
    if (count === 0) {
      const menuItems = [
        {
          name: "Jollof Rice",
          description: "Traditional Nigerian jollof rice with chicken",
          price: 2500,
          category: "main"
        },
        {
          name: "Fried Rice",
          description: "Special fried rice with assorted meat",
          price: 2800,
          category: "main"
        },
        {
          name: "Pounded Yam & Egusi",
          description: "Pounded yam with egusi soup",
          price: 3200,
          category: "main"
        },
        {
          name: "Chicken Suya",
          description: "Spicy grilled chicken skewers",
          price: 1800,
          category: "appetizer"
        },
        {
          name: "Chapman",
          description: "Refreshing Nigerian cocktail",
          price: 1200,
          category: "drink"
        },
        {
          name: "Zobo",
          description: "Hibiscus drink",
          price: 800,
          category: "drink"
        }
      ];
      await MenuItem.insertMany(menuItems);
      console.log('Menu items initialized');
    }
  } catch (error) {
    console.error('Error initializing menu:', error);
  }
};


module.exports = {
  MenuItem,
  initializeMenu
};