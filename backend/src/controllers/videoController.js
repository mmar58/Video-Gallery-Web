const prisma = require('../config/database');
const path = require('path');
const fileUtils = require('../utils/fileUtils');

exports.getAllVideos = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const [videos, total] = await Promise.all([
            prisma.video.findMany({
                skip,
                take: limit,
                orderBy: { created_at: 'desc' },
                include: {
                    categories: true,
                    tags: true
                }
            }),
            prisma.video.count()
        ]);

        res.json({
            success: true,
            data: videos,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.getVideoById = async (req, res, next) => {
    try {
        const video = await prisma.video.findUnique({
            where: { id: parseInt(req.params.id) },
            include: {
                categories: true,
                tags: true
            }
        });

        if (!video) {
            const error = new Error('Video not found');
            error.statusCode = 404;
            throw error;
        }

        res.json({
            success: true,
            data: video
        });
    } catch (error) {
        next(error);
    }
};
