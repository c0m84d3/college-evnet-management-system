const http = require('http');
const fs = require('fs');
const path = require('path');

const root = process.cwd();
const port = 5000;

const contentTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp'
};

const server = http.createServer((req, res) => {
    let requestPath = req.url.split('?')[0];
    if (requestPath === '/') requestPath = '/index.html';

    const filePath = path.join(root, requestPath);
    if (!filePath.startsWith(root)) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
    }

    fs.readFile(filePath, (error, data) => {
        if (error) {
            res.statusCode = 404;
            res.end('Not Found');
            return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.setHeader('Content-Type', contentTypes[ext] || 'text/plain');
        res.end(data);
    });
});

server.listen(port, () => {
    console.log(`Local static server running at http://127.0.0.1:${port}`);
});
