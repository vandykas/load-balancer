import http from "node:http";
import fs from "node:fs";
import zlib from "node:zlib";
import crypto from "node:crypto";

function cookieParser(header) {
    const cookies = {};
    if (header) {
        for (const cookie of header.split(";")) {
            const split = cookie.split("=");
            cookies[split[0].trim()] = split[1].trim();
        }
    }
    return cookies;
}

const proxy = new http.Server();

const hosts = ["127.0.0.1", "127.0.0.2"];
let currentHost = 0;
proxy.on("request", (req, res) => {
    const method = req.method;
    const path = req.url;

    const host = hosts[currentHost];
    currentHost = (currentHost + 1) % 2;

    if (method === "GET" && path !== "/admin") {
        // const content = fs.createReadStream("templates/index.html");
        // content.pipe(res);
        const server = http.request({
            host: host,
            port: 8000,
            method: method,
            path: path,
            headers: req.headers
        })

        req.pipe(server);

        server.on("response", (serverResponse) => {
            res.writeHead(serverResponse.statusCode, serverResponse.headers);
            serverResponse.pipe(res);
        });
    }
    else if (method === "GET" && path === "/admin") {
        const cookies = cookieParser(req.headers.cookie);
        const sessionId = cookies["session_id"];

        let content;
        if (sessionId === undefined) {
            content = fs.createReadStream("templates/login.html");
        }
        else {
            content = fs.createReadStream("templates/statistic.html");
        }

        res.writeHead(200, {
            "Content-Type": "text/html",
            "Content-Encoding": "gzip",
        })
        content.pipe(zlib.createGzip()).pipe(res);
    }

    else if (method === "POST" && path === "/admin") {
        let body = "";

        req.on("data", (chunk) => {
            body += chunk;
        });

        req.on("end", () => {
            // const params = new URLSearchParams(body);
            // const username = params.get("username");
            // const password = params.get("password");

            const params = body.split("&");
            const username = params[0].split("=")[1];
            const password = params[1].split("=")[1];

            const sessionId = crypto.randomBytes(32).toString("hex");
            res.writeHead(301, {
                "Set-Cookie": `session_id=${sessionId}; Path=/admin;`,
                "Location": "/admin",
            });
            res.end();
        })
    }
})

proxy.listen(8080)