require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const { PrismaClient } = require('@prisma/client');

const PORT = process.env.PORT || 3000;
const prisma = new PrismaClient();

const server = http.createServer(app);

async function start() {
    try {
        // Check database connection
        // await prisma.$connect();
        // console.log('Database connected successfully');

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

start();
