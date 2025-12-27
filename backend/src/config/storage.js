const path = require('path');

const VIDEO_DIRECTORIES = process.env.VIDEO_DIRECTORIES
    ? process.env.VIDEO_DIRECTORIES.split(',').map(p => path.resolve(p.trim()))
    : [];

const THUMBNAIL_DIR = process.env.THUMBNAIL_DIR
    ? path.resolve(process.env.THUMBNAIL_DIR)
    : path.resolve(__dirname, '../../storage/thumbnails');

const UPLOAD_DIR = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.resolve(__dirname, '../../uploads');

module.exports = {
    VIDEO_DIRECTORIES,
    THUMBNAIL_DIR,
    UPLOAD_DIR
};
