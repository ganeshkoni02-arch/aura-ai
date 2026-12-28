const chatBox = document.getElementById("chatBox");

const userInput = document.getElementById("userInput");

const sendBtn = document.getElementById("sendBtn");

let history = [];

let loading = false;


// Display messages

function addMessage(message, type) {

    const welcome = document.getElementById("welcome");

    if (welcome) {
        welcome.remove();
    }

    const div = document.createElement("div");

    div.className = "message " + type;

    div.textContent = message;

    chatBox.appendChild(div);

    chatBox.scrollTop = chatBox.scrollHeight;

    return div;
}


// Suggested questions

function suggest(text) {

    userInput.value = text;

    sendMessage();
}


// Send message to Aura AI

async function sendMessage() {

    const message = userInput.value.trim();

    if (!message || loading) return;

    loading = true;

    sendBtn.disabled = true;

    addMessage(message, "user");

    userInput.value = "";

    const thinking = addMessage(
        "✦ Aura AI is thinking...",
        "bot"
    );

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 90000);


    try {

        const response = await fetch("/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                history: [
                    ...history,
                    {
                        role: "user",
                        text: message
                    }
                ]

            }),

            signal: controller.signal

        });


        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.reply || "Server error"
            );

        }

        if (!data.reply) {

            throw new Error("Empty AI response");

        }

        thinking.textContent = data.reply;

        history.push(
            {
                role: "user",
                text: message
            },
            {
                role: "model",
                text: data.reply
            }
        );


    } catch (error) {

        if (error.name === "AbortError") {

            thinking.textContent =
                "Aura AI is taking too long. Please try again.";

        } else {

            thinking.textContent =
                "Error: " + error.message;

        }

        console.error(error);

    } finally {

        clearTimeout(timeout);

        loading = false;

        sendBtn.disabled = false;

        userInput.focus();

    }

}


// Enter key to send

userInput.addEventListener("keydown", function(event) {

    if (
        event.key === "Enter" &&
        !event.shiftKey
    ) {

        event.preventDefault();

        sendMessage();

    }

});


// Reset chat

function resetChat() {

    if (loading) return;

    history = [];

    chatBox.innerHTML = `

        <div class="welcome" id="welcome">

            <div class="welcome-icon">✦</div>

            <h1>Hello! I'm Aura AI.</h1>

            <p>Your personal AI assistant.</p>

            <div class="suggestions">

                <button onclick="suggest('Explain artificial intelligence')">
                    ✨ Explain AI
                </button>

                <button onclick="suggest('Teach me Python programming')">
                    💻 Learn Programming
                </button>

                <button onclick="suggest('Give me five unique business ideas')">
                    💡 Generate Ideas
                </button>

                <button onclick="suggest('Explain science in simple words')">
                    📚 Learn Science
                </button>

            </div>

        </div>

    `;

}


// New Chat button

document.getElementById("newChat")
    .addEventListener("click", resetChat);


// Clear Chat button

document.getElementById("clearChat")
    .addEventListener("click", resetChat);