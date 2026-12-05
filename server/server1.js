import http from "node:http";
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";

const server = new http.Server();

server.on("request", (req, res) => {
    const method = req.method;
    let pathurl = req.url;

    console.log(method);
    console.log(req.url);

    if (pathurl.endsWith('jpg')) {
        res.writeHead(200, {
            "Content-Type": "image/jpg",
            // "content-encoding": "gzip",
            // "Transfer-Encoding": "chunked"
        });
        // const imgPath = path.resolve(import.meta.dirname, pathurl);
        // const img = fs.createReadStream(pathurl);

        const content = fs.createReadStream(pathurl);
        content.pipe(zlib.createGzip()).pipe(res);
    } else {
        res.writeHead(200, {
            "Content-Type": "text/html",
            "content-encoding": "gzip",
            // "Transfer-Encoding": "chunked"
        });
        pathurl = "templates/content1.html";

        const content = fs.createReadStream(pathurl);
        content.pipe(zlib.createGzip()).pipe(res);
    }



    // res.write("<!DOCTYPE html>");
    // res.write("<html><body>");
    // res.write("<h1>Server 1, GET</h1>");
    // res.end("</body></html>");

});

server.listen({
    host: "127.0.0.1",
    port: 8000
});