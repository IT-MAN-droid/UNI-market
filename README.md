# University Marketplace - Lusaka

A simple, lightweight marketplace platform designed specifically for university students in Lusaka, Zambia. This platform allows students to buy and sell items among themselves using mobile money payments.

## Features

- **Student-to-Student Trading**: Buy and sell items with fellow university students
- **Mobile Money Integration**: Easy payments using phone numbers (Airtel Money, MTN Mobile Money, Zamtel Kwacha)
- **University-Specific**: Filter by university (University of Zambia, Copperbelt University, etc.)
- **Low Network Optimized**: Designed to work efficiently even in areas with poor internet connectivity
- **Simple Interface**: Clean, mobile-friendly design that's easy to navigate
- **Real-time Transactions**: Track your buying and selling activities

## Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js with Express.js
- **Database**: SQLite (lightweight, no setup required)
- **Authentication**: JWT tokens
- **File Upload**: Multer for image handling

## Installation

1. **Clone or download the project files**

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   npm start
   ```

4. **Open your browser** and visit:
   ```
   http://localhost:3000
   ```

## Usage

### For Students

1. **Register**: Create an account with your university email and phone number
2. **Browse Items**: Search and filter items by category, university, or keywords
3. **Buy Items**: Click "Buy Now" and follow the mobile money payment instructions
4. **Sell Items**: List your items with photos and descriptions
5. **Track Transactions**: Monitor your buying and selling activities

### Payment Process

1. When buying an item, you'll see the seller's phone number
2. Use your mobile money app to send the payment
3. Confirm the payment in the system
4. The seller will be notified and can mark the transaction as complete

## API Endpoints

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - User login

### Products
- `GET /api/products` - Get all products (with filters)
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create new product (authenticated)

### Transactions
- `POST /api/transactions` - Create transaction
- `GET /api/my-transactions` - Get user's transactions
- `PUT /api/transactions/:id/status` - Update transaction status

### User
- `GET /api/my-products` - Get user's products

## Database Schema

### Users Table
- id, username, email, password, phone_number, university, created_at

### Products Table
- id, title, description, price, category, condition, image_url, seller_id, seller_phone, status, created_at

### Transactions Table
- id, product_id, buyer_id, seller_id, amount, status, created_at

## Mobile Money Integration

The platform is designed to work with Zambian mobile money services:

- **Airtel Money**: Send money to seller's phone number
- **MTN Mobile Money**: Transfer funds directly
- **Zamtel Kwacha**: Use Zamtel's mobile money service

## Optimization for Low Network

- Lightweight design with minimal external dependencies
- Optimized images and lazy loading
- Offline detection and user notifications
- Simple, fast-loading interface
- Minimal JavaScript for better performance

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Input validation and sanitization
- File upload restrictions
- CORS protection

## Deployment

For production deployment:

1. Set environment variables:
   ```bash
   export PORT=3000
   export JWT_SECRET=your_secret_key_here
   ```

2. Use a process manager like PM2:
   ```bash
   npm install -g pm2
   pm2 start server.js --name "university-marketplace"
   ```

3. Set up reverse proxy with Nginx (optional)

## Contributing

This is a community project for Zambian university students. Contributions are welcome!

## License

MIT License - Feel free to use and modify for your university.

## Support

For issues or questions, please contact the development team or create an issue in the project repository.

---

**Built with ❤️ for Zambian University Students**

