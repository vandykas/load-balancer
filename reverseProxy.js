import http from "node:http";
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
import crypto, { createHash } from "node:crypto";
import https from "node:https";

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

function formParser(header) {
    const fields = {};
    if (header) {
        for (const field of header.split("&")) {
            const split = field.split("=");
            fields[split[0].trim()] = split[1].trim();
        }
    }
    return fields;
}

const privateKeyPath = path.resolve(import.meta.dirname, "server.key");
const certificatePath = path.resolve(import.meta.dirname, "server.crt");
const privateKey = fs.readFileSync(privateKeyPath);
const certificate = fs.readFileSync(certificatePath);

const proxy = https.Server({
    key: privateKey, 
    cert: certificate, 
})

const hosts = ["127.0.0.1", "127.0.0.2"];
const statistics = {};
for (const host of hosts) {
    statistics[host] = 0;
}

let currentHost = 0;

const sessions = {};

const users = {
    'admin': createHash('sha256').update('admin').digest('hex'),
    'vandyka': createHash('sha256').update('vandyka').digest('hex'),
    'kin': createHash('sha256').update('kin').digest('hex'),
}

proxy.on("request", (req, res) => {
    const method = req.method;
    const url = req.url;

    console.log(method);
    console.log(url);

    if (method === 'GET') {
        if (url.startsWith("/admin")) {
            if (url.endsWith('.css')) {
                res.writeHead(200, {
                    "Content-Type": "text/css",
                    "Content-Encoding": "gzip",
                });

                const content = fs.createReadStream(path.join(import.meta.dirname, url.substring(7)));
                content.pipe(zlib.createGzip()).pipe(res);
            }
            else if (url.endsWith('.js')) {
                res.writeHead(200, {
                    "Content-Type": "text/javascript",
                    "Content-Encoding": "gzip",
                });

                const content = fs.createReadStream(path.join(import.meta.dirname, url.substring(7)));
                content.pipe(zlib.createGzip()).pipe(res);
            }
            else if (url.endsWith('.ico')) {
                res.writeHead(200, {
                    "Content-Type": "image/x-icon",
                });

                const content = fs.createReadStream(path.join(import.meta.dirname, "/assets/icon" + url));
                content.pipe(res);
            }
            else if (url === '/admin/statistics') {
                const statisticsArr = [statistics[hosts[0]], statistics[hosts[1]]];
                const body = JSON.stringify(statisticsArr);
                res.writeHead(200, {
                    "Content-Type": "application/json",
                    "Content-Length": Buffer.byteLength(body),
                });
                res.end(body);
            }
            else if (url === '/admin/login') {
                const cookies = cookieParser(req.headers.cookie);
                const sessionId = cookies["session_id"];

                if (sessionId) {
                    res.writeHead(301, {
                        "Location": "/admin/statistic",
                    });
                    res.end();
                }
                else {
                    const content = fs.createReadStream(path.join(import.meta.dirname, "/templates" + url + ".html"));
                    res.writeHead(200, {
                        "Content-Type": "text/html",
                        "Content-Encoding": "gzip",
                    });
                    content.pipe(zlib.createGzip()).pipe(res);
                }
            }
            else {
                const cookies = cookieParser(req.headers.cookie);
                const sessionId = cookies["session_id"];

                if (!sessionId) {
                    res.writeHead(301, {
                        "Location": "/admin/login",
                    });
                    res.end();
                }
                else {
                    const content = fs.createReadStream(path.join(import.meta.dirname, "/templates" + url + ".html"));
                    res.writeHead(200, {
                        "Content-Type": "text/html",
                        "Content-Encoding": "gzip",
                    });
                    content.pipe(zlib.createGzip()).pipe(res);
                }
            }
        }
        else if (url === '/' || url === '/fuji' || url.endsWith('css') || url.endsWith('jpg') || url === '/kilimanjaro') {
            if (url === '/') {
                res.writeHead(301, {
                    "Location": "/fuji",
                });
                res.end();
            }
            else {
                const host = hosts[currentHost];
                currentHost = (currentHost + 1) % 2;

                statistics[host]++;
                const server = http.request({
                    host: host,
                    port: 8000,
                    method: method,
                    path: url,
                    headers: req.headers,
                });

                req.pipe(server);
                server.on("response", (serverResponse) => {
                    res.writeHead(serverResponse.statusCode, serverResponse.headers);
                    serverResponse.pipe(res);
                });
            }
        }
        else if (url === '/notfound') {
            res.write("404 Not Found");
            res.end();
        }
        else {
            res.writeHead(301, {
                "Location": "/notfound",
            });
            res.end();
        }
    }
    else if (method === "POST") {
        if (url === "/admin/statistic") {
            let body = "";

            req.on("data", (chunk) => {
                body += chunk;
            });

            req.on("end", () => {
                const params = formParser(body);
                const username = params["username"];
                const password = params["password"];

                const sessionId = crypto.randomBytes(32).toString("hex");
                sessions[sessionId] = username;

                if (createHash('sha256').update(password).digest('hex') === users[username]) {
                    res.writeHead(301, {
                        "Set-Cookie": `session_id=${sessionId}; Path=/admin; Secure; HttpOnly; SameSite=Lax; MaxAge=3600`,
                        "Location": "/admin/statistic",
                    });
                }
                else {
                    res.writeHead(301, {
                        "Location": "/admin/login",
                    });
                }

                res.end();
            });

        }
        else if (url === "/admin/login") {
            res.writeHead(301, {
                "Set-Cookie": `session_id=; Path=/admin; Max-Age=0; Secure; HttpOnly; SameSite=Lax`,
                "Location": "/admin",
            });
            res.end();
        }
    }
});

proxy.listen(8080);