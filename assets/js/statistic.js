(async () => {
    await insertStatistics(requestStatistics());
})()

async function requestStatistics() {
    const url = "http://localhost:8080/statistics";
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Response status: ${response.status}`);
        }

        const result = await response.json();
        console.log(result);
        return result;
    } catch (error) {
        console.error(error.message);
    }
}

async function insertStatistics(data) {
    const servers = document.querySelectorAll("p");
    const statistics = await requestStatistics();
    for (let i = 0; i < servers.length; i++) {
        servers[i].textContent = statistics[i];
    }
}