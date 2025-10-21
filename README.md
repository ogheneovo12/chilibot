# ChiliBot - Food Ordering System

A full-stack web application that enables customers to place food orders through an interactive chat interface. Built with Node.js, Express, MongoDB, and modern web technologies.

## 🌟 Features

### Core Functionality
- **Interactive Chat Interface** - Natural conversation-based ordering system
- **Menu Management** - Dynamic menu with categories and availability
- **Order Processing** - Add items, modify quantities, and checkout
- **Payment Integration** - Secure payment processing via Paystack
- **Order Scheduling** - Schedule orders for future dates/times
- **Order History** - Track past orders and status
- **Session Management** - Persistent user sessions without login

### User Experience
- **Responsive Design** - Works seamlessly on desktop and mobile devices
- **Real-time Updates** - Live order status and payment confirmation
- **Intuitive Navigation** - Button-based and text input options
- **Order Summary** - Detailed order breakdown with pricing

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web application framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **Express-session** - Session management
- **Axios** - HTTP client for API calls

### Frontend
- **Handlebars** - Templating engine
- **Vanilla JavaScript** - Client-side functionality
- **CSS3** - Styling with modern features
- **HTML5** - Markup structure

### Payment Integration
- **Paystack** - Payment gateway for Nigerian transactions

## 📁 Project Structure

```
chilibot/
├── models/
│   ├── MenuItem.js      # Menu items schema and initialization
│   ├── Order.js         # Orders schema with status tracking
│   └── User.js          # User session management
├── routes/
│   └── chat.js          # All application routes and logic
├── views/
│   ├── layouts/
│   │   └── main.hbs     # Main layout template
│   └── chat.hbs         # Chat interface template
├── public/
│   ├── style.css        # Application styles
│   └── chat.js          # Frontend chat functionality
├── app.js               # Application entry point
└── .env                 # Environment variables
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- Paystack account (for payment processing)

### Step-by-Step Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd restaurant-chatbot
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create a `.env` file in the root directory:
   ```env
   DATABASE_URL=mongodb://localhost:27017/chilibot
   SESSION_SECRET=your-session-secret-key
   PAYSTACK_PUBLIC_KEY=your-paystack-public-key
   PAYSTACK_SECRET_KEY=your-paystack-secret-key
   PORT=3000
   ```

4. **Database Setup**
   - Ensure MongoDB is running
   - The application will automatically create and initialize menu items

5. **Start the application**
   ```bash
   npm start
   ```

6. **Access the application**
   Open your browser and navigate to `http://localhost:3000`

## 📋 API Endpoints

### Chat Routes
- `GET /` - Render chat interface
- `POST /message` - Process user messages and commands
- `POST /payment/initialize` - Initialize payment transaction
- `GET /payment/verify` - Verify payment callback from Paystack

## 💬 Chat Commands

### Main Menu Options
- **1** - Place an order (view menu)
- **99** - Checkout order
- **98** - View order history
- **97** - View current order
- **0** - Cancel order

### Order Flow
1. Select "Place an order" to view available menu items
2. Choose items by number (item_1, item_2, etc.)
3. View current order to see selected items
4. Checkout to complete order
5. Provide email for order confirmation
6. Choose payment or scheduling options

## 🍽️ Menu Structure

The application comes pre-loaded with Nigerian cuisine:

### Main Courses
- Jollof Rice with Chicken - ₦2,500
- Fried Rice with Assorted Meat - ₦2,800
- Pounded Yam & Egusi Soup - ₦3,200

### Appetizers
- Chicken Suya (Spicy grilled skewers) - ₦1,800

### Drinks
- Chapman (Nigerian cocktail) - ₦1,200
- Zobo (Hibiscus drink) - ₦800

## 💳 Payment Integration

### Paystack Configuration
1. Create a Paystack account at [paystack.com](https://paystack.com)
2. Obtain your public and secret keys from the dashboard
3. Add them to your `.env` file
4. Configure webhook/callback URL in Paystack dashboard

### Payment Flow
1. User initiates payment from chat interface
2. System redirects to Paystack payment page
3. User completes payment on Paystack
4. Paystack redirects back to application with status
5. System updates order payment status accordingly

## 🗃️ Database Models

### User Model
- Session-based authentication
- Email for order confirmation
- Current order reference
- Order history tracking

### Order Model
- Multi-status tracking (pending, placed, paid, cancelled, scheduled)
- Payment status management
- Scheduled order support
- Itemized order details with pricing

### MenuItem Model
- Categorized menu items
- Price and availability tracking
- Automatic initialization with sample data

## 🔧 Customization

### Adding New Menu Items
Modify the `initializeMenu` function in `models/MenuItem.js`:

```javascript
const menuItems = [
  {
    name: "Your New Item",
    description: "Item description",
    price: 1500,
    category: "main" // or "appetizer", "drink"
  }
  // Add more items...
];
```

### Modifying Categories
Update the category field in menu items and ensure consistency across the application.

### Styling Customization
Edit `public/style.css` to match your brand colors and design preferences.

## 🚨 Error Handling

The application includes comprehensive error handling for:
- Invalid user inputs
- Payment processing failures
- Database connection issues
- Session management errors
- API integration problems

## 📱 Responsive Design

The interface is optimized for:
- Desktop computers (800px+)
- Tablets (480px - 800px)
- Mobile devices (< 480px)

## 🔒 Security Features

- Input validation and sanitization
- XSS protection through HTML escaping
- Session-based user isolation
- Secure payment processing
- MongoDB injection prevention

## 🛠️ Development

### Running in Development Mode
```bash
npm run dev
```

### Environment Variables for Development
```env
NODE_ENV=development
DATABASE_URL=mongodb://localhost:27017/chilibot
```

## 📈 Future Enhancements

Potential features for future versions:
- Admin dashboard for order management
- Real-time order tracking
- SMS notifications
- Multiple restaurant support
- Advanced analytics and reporting
- Integration with delivery services

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
1. Check the application logs for errors
2. Verify environment variable configuration
3. Ensure MongoDB is running and accessible
4. Confirm Paystack keys are correct and active

---

**Note**: This application is designed for the Nigerian market with Naira pricing and Paystack payment integration. Modify the payment gateway and currency for other regions.