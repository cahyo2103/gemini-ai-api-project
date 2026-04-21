import { GoogleGenAI } from "@google/genai";
import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import cors from 'cors';
import path from 'path';
import {fileURLToPath} from 'url';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const upload = multer();
const port = 3000;
const model = 'gemini-2.5-flash-lite';

// The client gets the API key from the environment variable `GEMINI_API_KEY`.
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, '../client')));

app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.post('/generate-text', async (req, res) => {
    try{
        const {prompt} = req.body;
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
        });
        res.status(200).json({result: response.text});
    }   catch(error) {
        res.status(500).json({message: error.message});
    }
});

app.post(
    '/generate-from-file',
    upload.single('file'),
    async (req, res) => {
        try{
            let {prompt} = req.body;
            const base64file = req.file.buffer.toString('base64');

            let contents;
            if (typeof prompt === 'string' && prompt.startsWith('[')) {
                // Assume it's JSON array of conversation
                const conversation = JSON.parse(prompt);
                contents = conversation.map(({role, text}) => ({
                    role,
                    parts: [{text}],
                }));
            } else {
                // Single prompt text
                contents = [{text: prompt}];
            }

            // Add the file
            contents.push({
                inlineData: {
                    data: base64file,
                    mimeType: req.file.mimetype,
                },
            });

            const response = await ai.models.generateContent({
                model,
                contents,
                generationConfig: {
                    temperature: 0.9,
                },
                systemInstruction: 'You are a helpful assistant that answers questions accurately and relevantly.',
            });
            res.status(200).json({result: response.text});
        }   catch (error) {
            res.status(500).json({message:error.message});
        }
    }
);

app.post('/api/chat', async (req, res) => {
    try {
        const {conversation} = req.body;

        if (!Array.isArray(conversation))
            throw new Error('Conversation must be an array');
        if (conversation.length < 1)
            throw new Error('Conversation must have at least 1 message');

        const contents = conversation.map(({role, text}) => ({
            role,
            parts: [{text}],
        }));

        const response = await ai.models.generateContent({
            model,
            contents,
            generationConfig: {
                temperature: 0.9,
            },
            systemInstruction: 'You are a helpful assistant that answers questions accurately and relevantly.',
        });
        res.status(200).json({result: response.text});
    } catch (error) {
        res.status(500).json({message: error.message});
    }
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
// async function main() {
//   const response = await ai.models.generateContent({
//     model: "gemini-2.5-flash-lite",
//     contents: "Siapa Presiden Pertama Negara Indonesia?",
//   });
//   console.log(response.text);
// }

// main();