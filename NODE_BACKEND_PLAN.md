# Node.js Backend Plan - Video Gallery API

## Project Overview

RESTful API backend for video gallery management system with support for multiple video directories, video metadata management, and media streaming.

## Technology Stack

* **Runtime**: Node.js (v18+)
* **Framework**: Express.js
* **Database**: MySQL
* **ORM**: Prisma or Sequelize
* **Video Processing**: FFmpeg (via fluent-ffmpeg)
* **File Upload**: Multer
* **Authentication**: (Optional) JWT for future user management
* **Environment**: dotenv
* **Validation**: Joi or Zod
* **Testing**: Jest + Supertest

## Project Structure

```
video-gallery-backend/
├── src/
│   ├── config/
│   │   ├── database.js          # Database configuration
│   │   ├── ffmpeg.js            # FFmpeg configuration
│   │   └── storage.js           # Storage paths configuration
│   ├── controllers/
│   │   ├── videoController.js   # Video CRUD operations
│   │   ├── categoryController.js
│   │   ├── searchController.js
│   │   └── streamController.js  # Video streaming
│   ├── models/
│   │   ├── Video.js
│   │   ├── Category.js
│   │   ├── Tag.js
│   │   └── VideoTag.js
│   ├── routes/
│   │   ├── videoRoutes.js
│   │   ├── categoryRoutes.js
│   │   ├── searchRoutes.js
│   │   └── streamRoutes.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   ├── validator.js
│   │   ├── uploadMiddleware.js
│   │   └── rateLimiter.js
│   ├── services/
│   │   ├── videoService.js      # Business logic
│   │   ├── thumbnailService.js  # Thumbnail generation
│   │   ├── scannerService.js    # Directory scanning
│   │   └── metadataService.js   # Video metadata extraction
│   ├── utils/
│   │   ├── fileUtils.js
│   │   ├── videoUtils.js
│   │   └── responseHandler.js
│   └── app.js                   # Express app setup
├── prisma/                      # If using Prisma
│   ├── schema.prisma
│   └── migrations/
├── uploads/                     # Temporary upload directory
├── .env.example
├── .env
├── package.json
└── server.js                    # Entry point
```

## Database Schema

### Videos Table

```sql
CREATE TABLE videos (
    id SERIAL PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255),
    title VARCHAR(255),
    description TEXT,
    file_path VARCHAR(500) NOT NULL,
    thumbnail_path VARCHAR(500),
    directory_id INTEGER REFERENCES directories(id),
    file_size BIGINT,
    duration INTEGER,              -- in seconds
    resolution VARCHAR(20),        -- e.g., "1920x1080"
    codec VARCHAR(50),
    fps INTEGER,
    bitrate INTEGER,
    likes INTEGER DEFAULT 0,
    rating DECIMAL(3,2) DEFAULT 0.0,  -- 0.00 to 5.00
    rating_count INTEGER DEFAULT 0,
    views INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,     -- Soft delete
    INDEX idx_filename (filename),
    INDEX idx_title (title),
    INDEX idx_rating (rating),
    INDEX idx_likes (likes)
);
```

### Categories Table

```sql
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7),              -- Hex color code
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Video_Categories Table (Many-to-Many)

```sql
CREATE TABLE video_categories (
    video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (video_id, category_id)
);
```

### Tags Table

```sql
CREATE TABLE tags (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Video_Tags Table (Many-to-Many)

```sql
CREATE TABLE video_tags (
    video_id INTEGER REFERENCES videos(id) ON DELETE CASCADE,
    tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (video_id, tag_id)
);
```

### Directories Table

```sql
CREATE TABLE directories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    path VARCHAR(500) NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT TRUE,
    watch_enabled BOOLEAN DEFAULT FALSE,  -- Auto-scan for new videos
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_scanned_at TIMESTAMP
);
```

## API Endpoints

### Video Management

```
GET     /api/videos                    # Get all videos (paginated, filterable)
GET     /api/videos/:id                # Get single video details
POST    /api/videos                    # Upload new video
PUT     /api/videos/:id                # Update video metadata
PATCH   /api/videos/:id/rename         # Rename video file
DELETE  /api/videos/:id                # Delete video
POST    /api/videos/:id/like           # Like/unlike video
POST    /api/videos/:id/rate           # Rate video (1-5)
PATCH   /api/videos/:id/view           # Increment view count
```

### Video Streaming

```
GET     /api/stream/:id                # Stream video (with range support)
GET     /api/thumbnails/:id            # Get video thumbnail
POST    /api/videos/:id/thumbnail      # Regenerate thumbnail
```

### Categories

```
GET     /api/categories                # Get all categories
POST    /api/categories                # Create category
PUT     /api/categories/:id            # Update category
DELETE  /api/categories/:id            # Delete category
POST    /api/videos/:id/categories     # Add categories to video
DELETE  /api/videos/:id/categories/:catId  # Remove category from video
```

### Tags

```
GET     /api/tags                      # Get all tags
POST    /api/tags                      # Create tag
DELETE  /api/tags/:id                  # Delete tag
POST    /api/videos/:id/tags           # Add tags to video
DELETE  /api/videos/:id/tags/:tagId    # Remove tag from video
```

### Search & Filter

```
GET     /api/search                    # Search videos
  Query params:
    - q: search query (title, description, filename)
    - category: filter by category
    - tags: filter by tags (comma-separated)
    - minRating: minimum rating
    - minLikes: minimum likes
    - sort: sort field (date, rating, likes, views, title)
    - order: asc/desc
    - page: page number
    - limit: items per page
```

### Directory Management

```
GET     /api/directories               # Get all directories
POST    /api/directories               # Add new directory
PUT     /api/directories/:id           # Update directory
DELETE  /api/directories/:id           # Remove directory
POST    /api/directories/:id/scan      # Manually scan directory for videos
GET     /api/directories/:id/videos    # Get videos from specific directory
```

## Key Features Implementation

### 1. Video Streaming with Range Support

```javascript
// Support for seeking, partial content delivery
app.get('/api/stream/:id', async (req, res) => {
  const video = await videoService.getById(req.params.id);
  const stat = fs.statSync(video.file_path);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize-1;
    const chunksize = (end-start)+1;
    const file = fs.createReadStream(video.file_path, {start, end});
    const head = {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': 'video/mp4',
    };
    res.writeHead(206, head);
    file.pipe(res);
  } else {
    const head = {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
    };
    res.writeHead(200, head);
    fs.createReadStream(video.file_path).pipe(res);
  }
});
```

### 2. Thumbnail Generation

```javascript
const ffmpeg = require('fluent-ffmpeg');

async function generateThumbnail(videoPath, outputPath, timestamp = '00:00:01') {
  return new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .screenshots({
        timestamps: [timestamp],
        filename: 'thumbnail.jpg',
        folder: path.dirname(outputPath),
        size: '320x240'
      })
      .on('end', () => resolve(outputPath))
      .on('error', (err) => reject(err));
  });
}
```

### 3. Video Metadata Extraction

```javascript
async function extractMetadata(videoPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) return reject(err);
      
      const videoStream = metadata.streams.find(s => s.codec_type === 'video');
      resolve({
        duration: Math.floor(metadata.format.duration),
        fileSize: metadata.format.size,
        resolution: `${videoStream.width}x${videoStream.height}`,
        codec: videoStream.codec_name,
        fps: eval(videoStream.r_frame_rate), // e.g., "30/1"
        bitrate: metadata.format.bit_rate
      });
    });
  });
}
```

### 4. Directory Scanner Service

```javascript
class ScannerService {
  async scanDirectory(directoryPath) {
    const videoExtensions = ['.mp4', '.avi', '.mkv', '.mov', '.wmv', '.flv', '.webm'];
    const files = await fs.promises.readdir(directoryPath);
    
    const videoFiles = files.filter(file => 
      videoExtensions.includes(path.extname(file).toLowerCase())
    );

    for (const file of videoFiles) {
      const filePath = path.join(directoryPath, file);
      
      // Check if already in database
      const existing = await Video.findOne({ where: { file_path: filePath } });
      if (existing) continue;

      // Extract metadata and create record
      const metadata = await metadataService.extract(filePath);
      const thumbnailPath = await thumbnailService.generate(filePath);
      
      await Video.create({
        filename: file,
        original_name: file,
        title: path.parse(file).name,
        file_path: filePath,
        thumbnail_path: thumbnailPath,
        ...metadata
      });
    }
  }

  // Watch directory for changes
  watchDirectory(directoryPath) {
    const watcher = chokidar.watch(directoryPath, {
      ignored: /(^|[\/\\])\../,
      persistent: true
    });

    watcher
      .on('add', path => this.handleNewFile(path))
      .on('unlink', path => this.handleDeletedFile(path));
  }
}
```

### 5. Search & Filter Implementation

```javascript
async function searchVideos(query) {
  const {
    q,
    category,
    tags,
    minRating = 0,
    minLikes = 0,
    sort = 'created_at',
    order = 'desc',
    page = 1,
    limit = 20
  } = query;

  const where = {
    deleted_at: null
  };

  // Text search
  if (q) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${q}%` } },
      { description: { [Op.iLike]: `%${q}%` } },
      { filename: { [Op.iLike]: `%${q}%` } }
    ];
  }

  // Filters
  if (minRating > 0) where.rating = { [Op.gte]: minRating };
  if (minLikes > 0) where.likes = { [Op.gte]: minLikes };

  // Pagination
  const offset = (page - 1) * limit;

  const videos = await Video.findAndCountAll({
    where,
    include: [
      {
        model: Category,
        where: category ? { name: category } : undefined,
        through: { attributes: [] }
      },
      {
        model: Tag,
        where: tags ? { name: { [Op.in]: tags.split(',') } } : undefined,
        through: { attributes: [] }
      }
    ],
    order: [[sort, order.toUpperCase()]],
    limit,
    offset,
    distinct: true
  });

  return {
    videos: videos.rows,
    total: videos.count,
    page: parseInt(page),
    totalPages: Math.ceil(videos.count / limit)
  };
}
```

## Configuration (.env)

```env
# Server
NODE_ENV=development
PORT=3000
API_PREFIX=/api

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=video_gallery
DB_USER=postgres
DB_PASSWORD=your_password

# Storage
VIDEO_DIRECTORIES=G:/Server/videos/assets/videos,D:/Videos,E:/Media
THUMBNAIL_DIR=./storage/thumbnails
UPLOAD_DIR=./uploads
MAX_UPLOAD_SIZE=5368709120  # 5GB in bytes

# FFmpeg
FFMPEG_PATH=/usr/bin/ffmpeg
FFPROBE_PATH=/usr/bin/ffprobe

# CORS
CORS_ORIGIN=http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW=15  # minutes
RATE_LIMIT_MAX=100    # requests per window
```

## Installation & Setup Steps

### 1. Initialize Project

```bash
mkdir video-gallery-backend
cd video-gallery-backend
npm init -y
```

### 2. Install Dependencies

```bash
# Core
npm install express dotenv cors helmet compression

# Database
npm install pg pg-hstore sequelize
# OR
npm install @prisma/client
npm install -D prisma

# Video Processing
npm install fluent-ffmpeg

# File Handling
npm install multer

# Validation
npm install joi

# Utilities
npm install chokidar       # File watching
npm install express-rate-limit
npm install morgan         # Logging

# Development
npm install -D nodemon
```

### 3. Database Setup

```bash
# Using Prisma
npx prisma init
npx prisma migrate dev --name init
npx prisma generate

# OR using Sequelize
npx sequelize-cli init
npx sequelize-cli db:migrate
```

### 4. FFmpeg Installation

* Windows: Download from https://ffmpeg.org/download.html
* Linux: `sudo apt install ffmpeg`
* Mac: `brew install ffmpeg`

## Development Workflow

### 1. Start Development Server

```bash
npm run dev
```

### 2. Watch for File Changes

```bash
# The scanner service can auto-detect new videos
# Configure in .env: WATCH_DIRECTORIES=true
```

### 3. Testing

```bash
npm test
```

## Performance Optimizations


1. **Video Streaming**
   * Implement HTTP range requests for seeking
   * Add caching headers for thumbnails
   * Consider HLS/DASH for adaptive streaming
2. **Database**
   * Add indexes on frequently queried fields (title, rating, likes)
   * Use connection pooling
   * Implement query result caching with Redis
3. **File System**
   * Use streaming for large file operations
   * Implement lazy thumbnail generation
   * Consider CDN for static assets
4. **API**
   * Rate limiting per IP
   * Response compression
   * API versioning

## Security Considerations


1. **Input Validation**
   * Validate all file uploads
   * Sanitize search queries
   * Check file types and sizes
2. **Path Traversal Prevention**
   * Validate all file paths
   * Use path.resolve() and verify within allowed directories
3. **SQL Injection**
   * Use parameterized queries (ORM handles this)
4. **CORS**
   * Configure allowed origins
   * Restrict methods and headers

## Deployment Considerations


1. **Environment Variables**
   * Never commit .env files
   * Use environment-specific configs
2. **Process Management**
   * Use PM2 for production
   * Configure cluster mode for scaling
3. **Logging**
   * Use Winston or Pino for structured logging
   * Log to files in production
   * Set up error tracking (Sentry)
4. **Monitoring**
   * Health check endpoint
   * Performance metrics
   * Disk space monitoring

## Migration from CodeIgniter


1. Export existing video metadata if database exists
2. Scan all video directories to populate database
3. Generate thumbnails for existing videos
4. Import categories/tags if they exist

## Next Steps


 1. Set up basic Express server
 2. Configure database and create migrations
 3. Implement video scanning service
 4. Create video streaming endpoint
 5. Build CRUD operations
 6. Add search and filtering
 7. Implement thumbnail generation
 8. Add category and tag management
 9. Optimize performance
10. Write tests


