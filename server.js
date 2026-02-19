const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increased limit for large data

// Paths
const DATA_FILE = path.join(__dirname, 'data', 'data.json');
const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');

// Ensure directories exist
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(path.dirname(DATA_FILE))) fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '{}', 'utf8');

// Static assets - Serve 'public' folder as root
app.use(express.static(path.join(__dirname, 'public')));

// Multer for Image Uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext).replace(/[^a-z0-9]/gi, '_').toLowerCase();
        cb(null, `${name}-${Date.now()}${ext}`);
    }
});
const upload = multer({ storage });

// --- HELPER FUNCTIONS ---
function loadData() {
    try {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(raw || '{}');
    } catch (e) {
        console.error("Error reading data file:", e);
        return { nodes: [], destinations: [] };
    }
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// --- API ROUTES ---

// GET Data
app.get('/api/data', (req, res) => {
    const data = loadData();
    // Transform object format to array format if necessary, or just send raw
    // Your frontend expects specific structure, let's ensure we send it cleanly
    const payload = {
        nodes: data.nodes || [],
        destinations: data.destinations || []
    };
    res.json(payload);
});

// POST (Save) Data
app.post('/api/data', (req, res) => {
    const { nodes, destinations } = req.body;
    
    // We overwrite the JSON file with the new state from the frontend
    // Ideally, we merge, but since frontend sends full state, this works
    const newData = {
        nodes: nodes || [],
        destinations: destinations || []
    };

    saveData(newData);
    console.log('✅ Data saved to data.json');
    res.json({ success: true });
});

// Upload Image
app.post('/api/upload', upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    // Return path relative to index.html
    const fileUrl = `uploads/${req.file.filename}`;
    res.json({ url: fileUrl });
});

// Catch-all for SPA
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📂 storing data in: ${DATA_FILE}`);
});