(async () => {
    document.addEventListener('click', async () => {
        await insertStatistics(await requestStatistics());
    })
    await insertStatistics(await requestStatistics());
})()

async function requestStatistics() {
    const url = "https://localhost:8080/admin/statistics";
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
    for (let i = 0; i < servers.length; i++) {
        servers[i].textContent = data[i] + " request";
    }
}