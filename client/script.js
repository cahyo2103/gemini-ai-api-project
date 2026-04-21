// script.js

// Select DOM elements
const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const fileInput = document.getElementById('file-input');
const chatBox = document.getElementById('chat-box');
const filePreview = document.getElementById('file-preview');

const API_URL = 'http://localhost:3000/api/chat'; // API endpoint for chat
// Array to hold conversation history
let messages = [];

// Function to handle file preview
function handleFilePreview() {
    const file = fileInput.files[0];
    filePreview.innerHTML = '';
    if (file) {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = document.createElement('img');
                img.src = e.target.result;
                filePreview.appendChild(img);
            };
            reader.readAsDataURL(file);
        }
        const fileName = document.createElement('span');
        fileName.textContent = `File: ${file.name}`;
        filePreview.appendChild(fileName);
    }
}

// Event listener for file input change
fileInput.addEventListener('change', handleFilePreview);

// Function to append a message to the chat box
function appendMessage(role, text, file = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    const textSpan = document.createElement('span');
    textSpan.innerHTML = text;
    messageDiv.appendChild(textSpan);
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = document.createElement('img');
            img.src = e.target.result;
            img.style.maxWidth = '100px';
            img.style.height = 'auto';
            img.style.borderRadius = '5px';
            img.style.marginTop = '5px';
            messageDiv.appendChild(img);
        };
        reader.readAsDataURL(file);
    }
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight; // Auto-scroll to bottom
}

// Function to add a temporary "Thinking..." message
function addThinking() {
    const thinkingDiv = document.createElement('div');
    thinkingDiv.className = 'message bot thinking';
    thinkingDiv.textContent = 'Thinking...';
    chatBox.appendChild(thinkingDiv);
    chatBox.scrollTop = chatBox.scrollHeight; // Auto-scroll to bottom
    return thinkingDiv;
}

// Function to clean and format the AI response
function cleanResponse(text) {
    // Remove bold markdown (**text**)
    text = text.replace(/\*\*(.*?)\*\*/g, '$1');
    // Remove italic markdown (*text*)
    text = text.replace(/\*(.*?)\*/g, '$1');
    // Replace double newlines with <br><br> for paragraph spacing
    text = text.replace(/\n\n/g, '<br><br>');
    // Replace single newlines with <br>
    text = text.replace(/\n/g, '<br>');
    return text;
}

// Event listener for form submission
form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const userMessage = input.value.trim();
    const file = fileInput.files[0];
    if (!userMessage && !file) return;
    input.value = '';
    fileInput.value = '';
    filePreview.innerHTML = ''; // Clear preview after send

    // Add user message to conversation and DOM
    const displayText = userMessage || `[File: ${file.name}]`;
    messages.push({ role: 'user', text: userMessage || '[File uploaded]' });
    appendMessage('user', displayText, file);

    // Add temporary "Thinking..." message
    const thinkingDiv = addThinking();

    try {
        let response;
        if (file) {
            // Send with file
            const formData = new FormData();
            formData.append('file', file);
            formData.append('prompt', JSON.stringify(messages));
            response = await fetch('/generate-from-file', {
                method: 'POST',
                body: formData
            });
        } else {
            // Send text only
            response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ conversation: messages })
            });
        }

        if (!response.ok) {
            throw new Error('Server error');
        }

        const data = await response.json();

        if (data.result) {
            // Replace "Thinking..." with AI response
            thinkingDiv.innerHTML = cleanResponse(data.result);
            thinkingDiv.classList.remove('thinking');
            chatBox.scrollTop = chatBox.scrollHeight; // Ensure scroll after content change
            // Add AI response to conversation history
            messages.push({ role: 'model', text: data.result });
        } else {
            throw new Error('No result received');
        }
    } catch (error) {
        // Replace "Thinking..." with error message
        thinkingDiv.textContent = 'Failed to get response from server.';
        thinkingDiv.classList.remove('thinking');
        chatBox.scrollTop = chatBox.scrollHeight; // Ensure scroll after content change
        // Do not add error message to conversation history
    }
});