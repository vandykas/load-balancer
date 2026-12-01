const button = document.getElementById("buttongw");

button.addEventListener("click", async () => {
    const response = await fetch('/', {
        method: 'POST',
        headers: {'Content-Type' : 'application/json'},
        body : JSON.stringify('AAAAAA')
    })
})