import http from "node:http";
import fs from "node:fs";

const proxy = new http.Server();

const hosts = ["127.0.0.1", "127.0.0.2"];
let currentHost = 0;
proxy.on("request", (req, res) => {
    const method = req.method;
    const path = req.url;

    const host = hosts[currentHost];
    currentHost = (currentHost + 1) % 2;

    if (method === "GET" && path === "/") {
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

    // else if (method === "GET" && path === "/admin") {
    //     console.log("something");
    //     const server = http.request({
    //         host: host,
    //         port: 8000,
    //         method: method,
    //         path: path,
    //         headers: req.headers,
    //     });

    //     req.pipe(server);

    //     server.on("response", (serverResponse) => {
    //         res.writeHead(serverResponse.statusCode, serverResponse.headers);
    //         serverResponse.pipe(res);
    //     });
    // }

    else if (method === "GET" && path === "/admin") {
        const content = fs.createReadStream("templates/index.html");
        content.pipe(res);
    }

    else if (method === "POST" && path === "/admin") {
        let body = ""

        req.on("data", (chunk) => {
            body += chunk;
        });

        req.on("end", () => {
            const fullURL = new URL("https://localhost:8080", req.headers.host)
            const params = new URLSearchParams(req.searchParams);
            const username = params.get("username");
            const password = params.get("password");

            console.log(username);
            console.log(password);
        })
    }

})

proxy.listen(8080)