import http from "node:http";
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
import crypto, { createHash } from "node:crypto";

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

const proxy = new http.Server();

const hosts = ["127.0.0.1", "127.0.0.2"];
const statistics = {};
for (const host of hosts) {
    statistics[host] = 0;
}

let currentHost = 0;

const sessions = {};

const users = {
    'admin': createHash('sha256').update('admin').digest('hex'),
    'vandika': createHash('sha256').update('vandika').digest('hex'),
    'kin': createHash('sha256').update('kin').digest('hex'),
}

proxy.on("request", (req, res) => {
    const method = req.method;
    const url = req.url;

    console.log(method);
    console.log(url);

    if (method === 'GET') {
        if (url === '/admin') {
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
            });
            content.pipe(zlib.createGzip()).pipe(res);
        }
        else if (url.startsWith('/admin')) {
            res.writeHead(200, {
                "Content-Type": "text/css",
            });

            const content = fs.createReadStream(path.join(import.meta.dirname, url.substring(7)));
            content.pipe(res);
        }
        else if (url === '/statistics') {
            const statisticsArr = [statistics[hosts[0]], statistics[hosts[1]]];
            const body = JSON.stringify(statisticsArr);
            res.writeHead(200, {
                "Content-Type": "text/plain",
                // "Content-Length": Buffer.byteLength(body),
            });
            res.write(body);
            res.end();
        }
        else if (url.endsWith(".js")) {
            res.writeHead(200, {
                "Content-Type": "text/javascript",
                "Content-Encoding": "gzip",
            });

            const file = fs.createReadStream(path.join(import.meta.dirname, url));
            file.pipe(zlib.createGzip()).pipe(res);
        }
        else if (url.endsWith('ico')) {
            res.writeHead(200, {
                "Content-Type": "image/x-icon",
            });

            const content = fs.createReadStream(path.join(import.meta.dirname, "/assets/icon" + url));
            content.pipe(res);
        }
        else if (url === '/' || url === '/home' || url.endsWith('css') || url.endsWith('jpg') || url === '/about') {
            if (url === '/') {
                res.writeHead(301, {
                    "Location": "/home",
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
            // console.log(url);

            res.writeHead(301, {
                "Location": "/notfound",
            });
            res.end();
        }
    }
    /*
    * 
    *   gw ngubah bagian sini kalau dari page login dia jadinya ke statistic, di formnya login juga gitu (method post, action /statistic)
    *   karena kek lebih masuk(?) menurut gw
    *   gw gatau kalian mau apa engga utk perubahannya, kalau ga mau ubah aja lagi 
    *   gw buat ini supaya ada tombol logout utk di statistic, karna gw bego jadinya gw nyontek tombol login
    *   moon maap
    *   
    *   untuk tombol log out nya ada di statistic.html dan methodnya post actionya ke /admin
     */
    else if (method === "POST" && url === "/statistic") {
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
                    "Location": "/admin",
                });
                // res.end();
            }
            else {
                res.writeHead(301, {
                    "Location": "/admin",
                });
            }

            res.end();
        });
    }

    /*
     * ini utk log out bang
     */
    else if(method === "POST" && url === "/admin"){
        res.writeHead(301,{
            "set-cookie":`session_id=; Path=/admin; Max-Age=0; Secure; HttpOnly; SameSite=Lax`,
            "location":"/admin",
        });
        res.end();
    }
});

proxy.listen(8080);