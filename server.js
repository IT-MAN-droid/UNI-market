const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const helmet = require('helmet');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'university_marketplace_secret_key_2024';

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Create uploads directory
const uploadsDir = 'public/uploads';
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// Database setup
const db = new sqlite3.Database('marketplace.db');

// Create tables
db.serialize(() => {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        phone_number TEXT NOT NULL,
        university TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Products table
    db.run(`CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        price REAL NOT NULL,
        category TEXT NOT NULL,
        condition TEXT NOT NULL,
        image_url TEXT,
        seller_id INTEGER NOT NULL,
        seller_phone TEXT NOT NULL,
        status TEXT DEFAULT 'available',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (seller_id) REFERENCES users (id)
    )`);

    // Transactions table
    db.run(`CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        buyer_id INTEGER NOT NULL,
        seller_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products (id),
        FOREIGN KEY (buyer_id) REFERENCES users (id),
        FOREIGN KEY (seller_id) REFERENCES users (id)
    )`);
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Routes

// Register
app.post('/api/register', async (req, res) => {
    try {
        const { username, email, password, phone_number, university } = req.body;
        
        if (!username || !email || !password || !phone_number || !university) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        // Check if user already exists
        db.get('SELECT id FROM users WHERE email = ? OR username = ?', [email, username], async (err, row) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            if (row) {
                return res.status(400).json({ error: 'User already exists' });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insert user
            db.run(
                'INSERT INTO users (username, email, password, phone_number, university) VALUES (?, ?, ?, ?, ?)',
                [username, email, hashedPassword, phone_number, university],
                function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to create user' });
                    }
                    
                    const token = jwt.sign({ id: this.lastID, username }, JWT_SECRET);
                    res.json({ 
                        message: 'User created successfully',
                        token,
                        user: { id: this.lastID, username, email, phone_number, university }
                    });
                }
            );
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
        res.json({
            message: 'Login successful',
            token,
            user: { 
                id: user.id, 
                username: user.username, 
                email: user.email, 
                phone_number: user.phone_number, 
                university: user.university 
            }
        });
    });
});

// Get all products
app.get('/api/products', (req, res) => {
    const { category, search, university } = req.query;
    let query = 'SELECT p.*, u.username, u.university FROM products p JOIN users u ON p.seller_id = u.id WHERE p.status = "available"';
    let params = [];

    if (category) {
        query += ' AND p.category = ?';
        params.push(category);
    }

    if (search) {
        query += ' AND (p.title LIKE ? OR p.description LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
    }

    if (university) {
        query += ' AND u.university = ?';
        params.push(university);
    }

    query += ' ORDER BY p.created_at DESC';

    db.all(query, params, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(rows);
    });
});

// Get single product
app.get('/api/products/:id', (req, res) => {
    const productId = req.params.id;
    
    db.get(
        'SELECT p.*, u.username, u.university FROM products p JOIN users u ON p.seller_id = u.id WHERE p.id = ?',
        [productId],
        (err, row) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            if (!row) {
                return res.status(404).json({ error: 'Product not found' });
            }
            res.json(row);
        }
    );
});

// Create product
app.post('/api/products', authenticateToken, upload.single('image'), (req, res) => {
    const { title, description, price, category, condition } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    if (!title || !description || !price || !category || !condition) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    // Get user's phone number
    db.get('SELECT phone_number FROM users WHERE id = ?', [req.user.id], (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }

        db.run(
            'INSERT INTO products (title, description, price, category, condition, image_url, seller_id, seller_phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [title, description, price, category, condition, imageUrl, req.user.id, user.phone_number],
            function(err) {
                if (err) {
                    return res.status(500).json({ error: 'Failed to create product' });
                }
                res.json({ 
                    message: 'Product created successfully',
                    productId: this.lastID 
                });
            }
        );
    });
});

// Create transaction
app.post('/api/transactions', authenticateToken, (req, res) => {
    const { product_id, amount } = req.body;

    if (!product_id || !amount) {
        return res.status(400).json({ error: 'Product ID and amount are required' });
    }

    // Get product details
    db.get('SELECT * FROM products WHERE id = ?', [product_id], (err, product) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        if (product.seller_id === req.user.id) {
            return res.status(400).json({ error: 'Cannot buy your own product' });
        }

        // Create transaction
        db.run(
            'INSERT INTO transactions (product_id, buyer_id, seller_id, amount, status) VALUES (?, ?, ?, ?, "pending")',
            [product_id, req.user.id, product.seller_id, amount],
            function(err) {
                if (err) {
                    return res.status(500).json({ error: 'Failed to create transaction' });
                }
                res.json({ 
                    message: 'Transaction created successfully',
                    transactionId: this.lastID,
                    sellerPhone: product.seller_phone
                });
            }
        );
    });
});

// Get user's products
app.get('/api/my-products', authenticateToken, (req, res) => {
    db.all(
        'SELECT * FROM products WHERE seller_id = ? ORDER BY created_at DESC',
        [req.user.id],
        (err, rows) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            res.json(rows);
        }
    );
});

// Get user's transactions
app.get('/api/my-transactions', authenticateToken, (req, res) => {
    db.all(
        `SELECT t.*, p.title, p.image_url, 
         buyer.username as buyer_name, seller.username as seller_name
         FROM transactions t 
         JOIN products p ON t.product_id = p.id
         JOIN users buyer ON t.buyer_id = buyer.id
         JOIN users seller ON t.seller_id = seller.id
         WHERE t.buyer_id = ? OR t.seller_id = ?
         ORDER BY t.created_at DESC`,
        [req.user.id, req.user.id],
        (err, rows) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            res.json(rows);
        }
    );
});

// Update transaction status
app.put('/api/transactions/:id/status', authenticateToken, (req, res) => {
    const { status } = req.body;
    const transactionId = req.params.id;

    if (!status || !['pending', 'completed', 'cancelled'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }

    db.run(
        'UPDATE transactions SET status = ? WHERE id = ? AND (buyer_id = ? OR seller_id = ?)',
        [status, transactionId, req.user.id, req.user.id],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ error: 'Transaction not found or unauthorized' });
            }
            res.json({ message: 'Transaction status updated successfully' });
        }
    );
});

// Serve static files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large. Maximum size is 5MB.' });
        }
    }
    res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Visit: http://localhost:${PORT}`);
});

