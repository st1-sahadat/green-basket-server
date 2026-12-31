import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import env from "../../config/env.js";

export const chatRouter = Router();

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })

chatRouter.post('/', async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (!message) {
        res.status(400).json({
            success: false,
            message: 'Message is required.'
        });
        return;
    }

    const interaction = await ai.interactions.create({
        model: env.GEMINI_AI_MODEL,
        input: message
    });

    res.json({
        success: true,
        message: interaction.output_text
    });
});

chatRouter.get('/general', async (req, res) => {
    const interaction = await ai.interactions.create({
        model:env.GEMINI_AI_MODEL,
        input: "give me next js install command"
    });
       
    console.log(interaction.output_text);

    res.send({
        message: interaction.output_text
    });
})


chatRouter.get('/stream', async (req, res) => {
    res.setHeader("Content-Type", "text/plain");
    
    const stream = await ai.interactions.create({
        model:env.GEMINI_AI_MODEL,
        input: "how to setup kali linux",
        stream: true,
    });
    for await (const event of stream){
        console.log(event);
        
    }
    console.log(" Streaming completed!");

    res.end();
})