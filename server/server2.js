import http from "node:http";
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";

const server = new http.Server();

server.on("request", (req, res) => {
    const method = req.method;
    let url = req.url;

    console.log(method);
    console.log(req.url);

    if (url.endsWith('jpg')) {
        res.writeHead(200, {
            "Content-Type": "image/jpg",
        });
        // url = "\\assets\\images\\" + url;

        const content = fs.createReadStream(path.join(import.meta.dirname, url));
        content.pipe(res);
    }
    else if (url.endsWith('css')) {
        res.writeHead(200, {
            "Content-Type": "text/css",
        });
        // url = "\\assets\\css\\" + url;

        const content = fs.createReadStream(path.join(import.meta.dirname, url));
        content.pipe(res);
    }

    else if (url.endsWith('ico')) {
        res.writeHead(200, {
            "Content-Type": "image/x-icon",
        });
        url = "/assets/icon" + url;

        console.log(url);

        const content = fs.createReadStream(path.join(import.meta.dirname, url));
        content.pipe(res);
    }
    else {
        res.writeHead(200, {
            "Content-Type": "text/html",
            "Content-Encoding": "gzip",
        });
        
        url = "\\templates\\" + url + ".html";

        const content = fs.createReadStream(path.join(import.meta.dirname, url));
        content.pipe(zlib.createGzip()).pipe(res);
    }
});

server.listen({
    host: "127.0.0.2",
    port: 8000,
});
